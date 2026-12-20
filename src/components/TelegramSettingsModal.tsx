"use client";

import { useState } from "react";
import {
  CheckCircle2,
  HelpCircle,
  Loader2,
  Save,
  Send,
  X,
} from "lucide-react";
import type { TelegramSettings } from "@/types";

interface TelegramSettingsModalProps {
  initialSettings: TelegramSettings;
  firebaseReady: boolean;
  onClose: () => void;
  onSave: (settings: Omit<TelegramSettings, "updatedAt">) => Promise<void>;
}

export function TelegramSettingsModal({
  initialSettings,
  firebaseReady,
  onClose,
  onSave,
}: TelegramSettingsModalProps) {
  const [botToken, setBotToken] = useState(initialSettings.botToken);
  const [chatId, setChatId] = useState(initialSettings.chatId);
  const [enabled, setEnabled] = useState(initialSettings.enabled);
  const [showHelp, setShowHelp] = useState(false);

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleTest = async () => {
    setFeedback(null);
    setTesting(true);
    try {
      const response = await fetch("/api/telegram/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botToken, chatId }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "تعذر إرسال الرسالة التجريبية.");
      }
      setFeedback({
        type: "success",
        text: "تم إرسال الرسالة التجريبية بنجاح! تفقد تطبيق تليجرام الآن.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "فشل اختبار الاتصال بتليجرام.",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await onSave({ botToken, chatId, enabled });
      setFeedback({
        type: "success",
        text: "تم حفظ إعدادات تنبيهات تليجرام في Firestore بنجاح.",
      });
      setTimeout(() => {
        onClose();
      }, 650);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "فشل حفظ إعدادات تليجرام.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Send className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                تنبيهات تليجرام التلقائية
              </h3>
              <p className="text-[11px] text-slate-400">
                استقبل رسالة فورية على تليجرام عند اكتشاف أو إضافة أي عرض جديد
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3">
            <div>
              <div className="text-xs font-bold text-white">
                تفعيل إرسال تنبيهات تليجرام
              </div>
              <div className="text-[11px] text-slate-400">
                يُرسل تلقائياً مع الفحص اليدوي والفحص التلقائي (Vercel Cron)
              </div>
            </div>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-5 w-5 accent-sky-500 rounded"
            />
          </label>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Telegram Bot Token
            </label>
            <input
              type="password"
              dir="ltr"
              value={botToken}
              onChange={(e) => setBotToken(e.target.value)}
              placeholder="1234567890:AAHxxxxxxxxxxxxxxxxxxxxxxxx"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Telegram Chat ID
            </label>
            <input
              type="text"
              dir="ltr"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              placeholder="مثال: 123456789 أو -1001234567890"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
            />
          </div>

          {/* Collapsible Setup Help */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-3">
            <button
              type="button"
              onClick={() => setShowHelp((prev) => !prev)}
              className="flex w-full items-center justify-between text-xs font-semibold text-sky-300 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4" />
                كيف أحصل على Bot Token و Chat ID؟
              </span>
              <span>{showHelp ? "إخفاء" : "عرض"}</span>
            </button>
            {showHelp && (
              <ol className="mt-2.5 list-decimal space-y-1.5 pr-4 text-[11px] leading-relaxed text-slate-300">
                <li>
                  افتح تليجرام وابحث عن <code className="text-sky-300">@BotFather</code> ثم أرسل الأمر <code className="text-sky-300">/newbot</code> لتحصل على الـ <b>Bot Token</b>.
                </li>
                <li>
                  ابدأ محادثة مع البوت الذي أنشأته واضغط <b>Start</b>.
                </li>
                <li>
                  للحصول على <b>Chat ID</b>، أرسل رسالة إلى <code className="text-sky-300">@userinfobot</code> أو <code className="text-sky-300">@RawDataBot</code> وسيرسل لك رقم المعرّف مباشرة.
                </li>
              </ol>
            )}
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                feedback.type === "success"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                  : "border-rose-500/35 bg-rose-500/10 text-rose-200"
              }`}
            >
              {feedback.type === "success" && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleTest}
              disabled={testing || !botToken.trim() || !chatId.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3.5 py-2.5 text-xs font-bold text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-50 cursor-pointer"
            >
              {testing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>إرسال رسالة تجريبية</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                إغلاق
              </button>
              <button
                type="submit"
                disabled={saving || !firebaseReady}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>حفظ الإعدادات</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
