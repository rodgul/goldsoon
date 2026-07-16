import { Layout } from "@/components/layout";
import { useListNotifications, useMarkAllNotificationsRead, useMarkNotificationRead, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCircle2, AlertCircle, Info, FileText } from "lucide-react";

export default function Notifications() {
  const { data: notifications, isLoading } = useListNotifications();
  const queryClient = useQueryClient();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const handleMarkAllRead = () => {
    markAllRead.mutate(undefined, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() })
    });
  };

  const handleMarkRead = (id: number) => {
    markRead.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() })
    });
  };

  const getIcon = (type: string) => {
    switch(type) {
      case 'alert': return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'success': return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'report': return <FileText className="w-5 h-5 text-blue-500" />;
      default: return <Info className="w-5 h-5 text-slate-500" />;
    }
  };

  const unreadCount = notifications?.filter(n => !n.isRead).length || 0;

  return (
    <Layout title="Notifications">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold text-slate-900">Your Inbox</h2>
            {unreadCount > 0 && (
              <span className="bg-blue-100 text-blue-700 py-0.5 px-2 rounded-full text-xs font-bold">
                {unreadCount} new
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead} disabled={markAllRead.isPending}>
              Mark all as read
            </Button>
          )}
        </div>

        <div className="space-y-4">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-4 p-4 border border-slate-200 rounded-xl bg-white">
                <Skeleton className="w-10 h-10 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))
          ) : notifications?.length === 0 ? (
            <div className="text-center py-16 bg-white border border-slate-200 rounded-xl">
              <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bell className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">All caught up</h3>
              <p className="text-slate-500">You have no new notifications.</p>
            </div>
          ) : (
            notifications?.map(n => (
              <div 
                key={n.id} 
                className={`relative flex gap-4 p-5 border rounded-xl transition-colors ${
                  n.isRead ? 'bg-white border-slate-200' : 'bg-blue-50/50 border-blue-100 shadow-sm'
                }`}
                onClick={() => !n.isRead && handleMarkRead(n.id)}
              >
                {!n.isRead && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-blue-500 rounded-r-md" />}
                <div className="shrink-0 mt-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${n.isRead ? 'bg-slate-100' : 'bg-white shadow-sm'}`}>
                    {getIcon(n.type)}
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className={`font-medium ${n.isRead ? 'text-slate-700' : 'text-slate-900'}`}>{n.title}</h4>
                    <span className="text-xs text-slate-400 whitespace-nowrap ml-4">
                      {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className={`text-sm ${n.isRead ? 'text-slate-500' : 'text-slate-700'}`}>{n.message}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}
