import { useState, useRef, useEffect } from "react";
import { PatientLayout } from "@/components/patient-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Send, MessageCircle, Stethoscope, User } from "lucide-react";
import {
  useListPatientMessages,
  useSendPatientMessage,
  useGetPatientMe,
  getListPatientMessagesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function PatientMessages() {
  const queryClient = useQueryClient();
  const { data: me } = useGetPatientMe();
  const { data: messages, isLoading } = useListPatientMessages();
  const send = useSendPatientMessage();
  const { toast } = useToast();
  const [body, setBody] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Real-time: subscribe to new messages via SSE
  useEffect(() => {
    if (!me?.assignedDoctorId) return;
    const es = new EventSource("/api/events/messages/patient", { withCredentials: true });
    es.onmessage = () => {
      queryClient.invalidateQueries({ queryKey: getListPatientMessagesQueryKey() });
    };
    es.onerror = () => es.close();
    return () => es.close();
  }, [me?.assignedDoctorId, queryClient]);

  const hasDoctor = !!me?.assignedDoctorId;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    try {
      await send.mutateAsync({ data: { body: body.trim() } });
      setBody("");
    } catch (err: any) {
      toast({ title: "Failed to send", description: err?.message, variant: "destructive" });
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (body.trim() && !send.isPending) handleSend(e as any);
    }
  }

  return (
    <PatientLayout title="Messages">
      <div className="flex flex-col h-[calc(100vh-8rem)] max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-200">
          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
            <Stethoscope className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <p className="font-semibold text-slate-800">
              {me?.assignedDoctorName ? `Dr. ${me.assignedDoctorName}` : "Your Doctor"}
            </p>
            <p className="text-xs text-slate-500">
              {hasDoctor ? "Assigned physician · live updates active" : "Not yet assigned"}
            </p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-3 pb-2">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="animate-spin w-5 h-5 text-slate-400" /></div>
          ) : !hasDoctor ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <MessageCircle className="w-12 h-12 text-slate-300 mb-3" />
              <p className="text-slate-500 font-medium">No assigned doctor</p>
              <p className="text-sm text-slate-400 mt-1">Contact the hospital to be assigned a doctor before messaging.</p>
            </div>
          ) : !messages?.length ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <MessageCircle className="w-12 h-12 text-slate-300 mb-3" />
              <p className="text-slate-500 font-medium">Start the conversation</p>
              <p className="text-sm text-slate-400 mt-1">Send a message to your doctor below.</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isPatient = msg.senderRole === "patient";
              return (
                <div key={msg.id} className={`flex ${isPatient ? "justify-end" : "justify-start"}`}>
                  <div className={`flex items-end gap-2 max-w-[75%] ${isPatient ? "flex-row-reverse" : ""}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      isPatient ? "bg-blue-100" : "bg-emerald-100"
                    }`}>
                      {isPatient
                        ? <User className="w-3.5 h-3.5 text-blue-600" />
                        : <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
                      }
                    </div>
                    <div>
                      <div className={`rounded-2xl px-4 py-2.5 text-sm ${
                        isPatient
                          ? "bg-blue-600 text-white rounded-br-sm"
                          : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-sm"
                      }`}>
                        {msg.body}
                      </div>
                      <p className={`text-[10px] text-slate-400 mt-1 ${isPatient ? "text-right" : ""}`}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        {" · "}
                        {new Date(msg.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        {hasDoctor && (
          <form onSubmit={handleSend} className="mt-4 flex gap-2 items-end border-t border-slate-200 pt-4">
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message… (Enter to send, Shift+Enter for new line)"
              rows={2}
              className="resize-none flex-1"
              disabled={send.isPending}
            />
            <Button
              type="submit"
              disabled={!body.trim() || send.isPending}
              className="bg-blue-600 hover:bg-blue-700 h-10 w-10 p-0 shrink-0"
            >
              {send.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </form>
        )}
      </div>
    </PatientLayout>
  );
}
