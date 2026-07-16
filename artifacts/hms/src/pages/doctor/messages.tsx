import { useState, useRef, useEffect } from "react";
import { DoctorLayout } from "@/components/doctor-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Send, Search, MessageCircle, User, Stethoscope, ArrowLeft } from "lucide-react";
import {
  useListDoctorPatients,
  useListDoctorPatientMessages,
  useCreateDoctorPatientMessage,
  getListDoctorPatientMessagesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

function Thread({ patientId, patientName }: { patientId: number; patientName: string }) {
  const queryClient = useQueryClient();
  const { data: messages, isLoading } = useListDoctorPatientMessages(patientId);
  const send = useCreateDoctorPatientMessage();
  const { toast } = useToast();
  const [body, setBody] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Real-time: subscribe to new messages via SSE
  useEffect(() => {
    const url = `/api/events/messages/doctor?patientId=${patientId}`;
    const es = new EventSource(url, { withCredentials: true });
    es.onmessage = () => {
      queryClient.invalidateQueries({
        queryKey: getListDoctorPatientMessagesQueryKey(patientId),
      });
    };
    es.onerror = () => {
      // silently close on error; polling continues via normal query refresh
      es.close();
    };
    return () => es.close();
  }, [patientId, queryClient]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    try {
      await send.mutateAsync({ patientId, data: { body: body.trim() } });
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
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-200">
        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center">
          <User className="w-4 h-4 text-blue-600" />
        </div>
        <div>
          <p className="font-semibold text-slate-800">{patientName}</p>
          <p className="text-xs text-slate-500">Patient · live updates active</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pb-2 min-h-0">
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="animate-spin w-5 h-5 text-slate-400" /></div>
        ) : !messages?.length ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <MessageCircle className="w-10 h-10 text-slate-300 mb-2" />
            <p className="text-slate-500 text-sm">No messages yet. Start the conversation.</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isDoctor = msg.senderRole === "doctor";
            return (
              <div key={msg.id} className={`flex ${isDoctor ? "justify-end" : "justify-start"}`}>
                <div className={`flex items-end gap-2 max-w-[75%] ${isDoctor ? "flex-row-reverse" : ""}`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${isDoctor ? "bg-emerald-100" : "bg-blue-100"}`}>
                    {isDoctor
                      ? <Stethoscope className="w-3 h-3 text-emerald-600" />
                      : <User className="w-3 h-3 text-blue-600" />
                    }
                  </div>
                  <div>
                    <div className={`rounded-2xl px-4 py-2.5 text-sm ${isDoctor
                      ? "bg-emerald-600 text-white rounded-br-sm"
                      : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-sm"
                    }`}>
                      {msg.body}
                    </div>
                    <p className={`text-[10px] text-slate-400 mt-1 ${isDoctor ? "text-right" : ""}`}>
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="mt-4 flex gap-2 items-end border-t border-slate-200 pt-4">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message… (Enter to send)"
          rows={2}
          className="resize-none flex-1"
          disabled={send.isPending}
        />
        <Button
          type="submit"
          disabled={!body.trim() || send.isPending}
          className="bg-emerald-600 hover:bg-emerald-700 h-10 w-10 p-0 shrink-0"
        >
          {send.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </Button>
      </form>
    </div>
  );
}

export default function DoctorMessages() {
  const { data: patients, isLoading } = useListDoctorPatients({});
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const filtered = patients?.filter((p) =>
    `${p.firstName} ${p.lastName}`.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const selected = patients?.find((p) => p.id === selectedId);

  return (
    <DoctorLayout title="Messages">
      <div className="flex h-[calc(100vh-10rem)] gap-4">
        {/* Patient list */}
        <div className={`flex flex-col w-72 shrink-0 ${selectedId ? "hidden md:flex" : "flex"}`}>
          <div className="mb-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patients…"
                className="pl-9"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1">
            {isLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin w-5 h-5 text-slate-400" /></div>
            ) : !filtered.length ? (
              <p className="text-sm text-slate-400 text-center py-8">No patients assigned yet.</p>
            ) : (
              filtered.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-md flex items-center gap-3 transition-colors ${
                    selectedId === p.id
                      ? "bg-emerald-50 border border-emerald-200"
                      : "hover:bg-slate-100"
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{p.firstName} {p.lastName}</p>
                    <p className="text-xs text-slate-400 truncate">{p.disease ?? "Patient"}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Message thread */}
        <div className={`flex-1 min-w-0 bg-white border border-slate-200 rounded-xl p-4 flex flex-col ${!selectedId ? "hidden md:flex" : "flex"}`}>
          {selectedId && selected ? (
            <>
              <button
                onClick={() => setSelectedId(null)}
                className="md:hidden flex items-center gap-1 text-sm text-slate-500 mb-3"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <Thread patientId={selectedId} patientName={`${selected.firstName} ${selected.lastName}`} />
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <MessageCircle className="w-12 h-12 text-slate-300 mb-3" />
              <p className="text-slate-500 font-medium">Select a patient to start messaging</p>
              <p className="text-sm text-slate-400 mt-1">Choose from the patient list on the left.</p>
            </div>
          )}
        </div>
      </div>
    </DoctorLayout>
  );
}
