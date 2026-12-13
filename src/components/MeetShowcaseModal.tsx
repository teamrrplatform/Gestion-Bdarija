import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Hand,
  Languages,
  Lightbulb,
  Lock,
  MessageCircle,
  Mic,
  MicOff,
  PenTool,
  Users,
  Video,
  VideoOff,
  X,
} from "lucide-react";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
  type PlatformAccessSettings,
} from "../lib/accessControl";

const MEET_MARKETING_PILLARS = [
  {
    id: "exercises",
    title: "تمارين تطبيقية",
    desc: "كنخدمو التمارين جماعة وكنصححو الأخطاء قدامك خطوة بخطوة.",
    icon: PenTool,
    accent: "text-amber-300",
  },
  {
    id: "lessons",
    title: "شرح الحصص",
    desc: "أي درس أو نقطة جاتك صعيبة كنبسطوها بالدارجة فـ النقاش المباشر.",
    icon: BookOpen,
    accent: "text-blue-300",
  },
  {
    id: "tips",
    title: "نصائح وتوجيه",
    desc: "طرق المراجعة، أسرار التفوق فالامتحانات، وتوجيهات سوق الشغل.",
    icon: Lightbulb,
    accent: "text-amber-300",
  },
  {
    id: "languages",
    title: "ممارسة اللغات",
    desc: "تدريب حي على الفرنسية والإنجليزية المهنية وسط جو تفاعلي بلا حشمة.",
    icon: Languages,
    accent: "text-blue-300",
  },
];

const GROUP_SEATS = [
  { id: "host", label: "المؤطّر", isHost: true },
  { id: "seat-1", label: "متدرب 01" },
  { id: "seat-2", label: "متدرب 02" },
  { id: "seat-3", label: "متدرب 03" },
  { id: "seat-4", label: "متدرب 04" },
];

interface MeetShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings?: PlatformAccessSettings;
  userEmail?: string | null;
  userName?: string | null;
}

export default function MeetShowcaseModal({
  isOpen,
  onClose,
  settings = DEFAULT_PLATFORM_SETTINGS,
  userEmail,
  userName,
}: MeetShowcaseModalProps) {
  const [micMuted, setMicMuted] = useState(true);
  const [camOff, setCamOff] = useState(true);
  const [handRaised, setHandRaised] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const whatsappJoinUrl = buildWhatsAppSubscribeUrl(settings, {
    email: userEmail,
    fullName: userName,
    customMessage:
      "السلام عليكم، بغيت نعرف كيفاش ننضم لحصص Google Meet المباشرة مع المجموعة (تمارين، حصص، نصائح، ولغات) فـ منصة Gestion Bdarija.",
  });

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="meet-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-blue-500/30 bg-[#060B18] text-slate-100 shadow-[0_24px_80px_-12px_rgba(37,99,235,0.5)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Dark Blue & Warm Gold Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-blue-600/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-amber-500/20 blur-3xl"
        />

        {/* Top Meeting Window Bar */}
        <div className="relative flex items-center justify-between gap-3 border-b border-blue-500/20 bg-slate-950/80 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
            <Video size={16} className="shrink-0 text-blue-400" />
            <span>Google Meet · حصص مباشرة داخل المنصة</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white"
          >
            <X size={17} />
          </button>
        </div>

        {/* Main Meeting Stage Body */}
        <div className="relative flex-1 overflow-y-auto p-4 sm:p-6">
          {/* Marketing Hook Header */}
          <div className="text-center">
            <h2
              id="meet-modal-title"
              className="text-balance text-xl font-black leading-snug text-white sm:text-2xl"
            >
              فايتك كثير فالحصص المباشرة مع{" "}
              <span className="bg-gradient-to-l from-amber-300 via-amber-200 to-blue-300 bg-clip-text text-transparent">
                المجموعة ديالك
              </span>
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-6 text-slate-300 sm:text-sm">
              المنصة ما كتوقفش غير عند الدروس المكتوبة — كل مجموعة عندها لقاء تفاعلي عبر{" "}
              <span dir="ltr" className="font-bold text-amber-300">
                Google Meet
              </span>{" "}
              كنجمعو فيه الفهم، التطبيق، والتواصل.
            </p>
          </div>

          {/* Video-Call Participant Tiles Visual (Abstracted, No Names/Times) */}
          <div className="mt-5 rounded-xl border border-blue-500/25 bg-gradient-to-br from-[#0A1430] via-[#081024] to-[#12101D] p-3.5 sm:p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-300">
              <span className="flex items-center gap-1.5 text-blue-300">
                <Users size={14} />
                <span>غرفة المجموعة المصغّرة</span>
              </span>
              <span className="text-amber-300">تفاعل مباشر بالصوت والصورة</span>
            </div>

            <div className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-3 sm:grid-cols-6">
              {GROUP_SEATS.map((seat) => (
                <div
                  key={seat.id}
                  className={`flex flex-col items-center justify-center rounded-xl border py-3 px-2 text-center ${
                    seat.isHost
                      ? "border-amber-400/55 bg-gradient-to-b from-amber-500/15 to-blue-950/60"
                      : "border-blue-500/20 bg-slate-900/75"
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full ${
                      seat.isHost
                        ? "bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950"
                        : "border border-blue-400/30 bg-blue-950/80 text-blue-300"
                    }`}
                  >
                    {seat.isHost ? <Mic size={15} /> : <Users size={14} />}
                  </div>
                  <span
                    className={`mt-1.5 text-[11px] font-bold ${
                      seat.isHost ? "text-amber-200" : "text-slate-300"
                    }`}
                  >
                    {seat.label}
                  </span>
                </div>
              ))}

              {/* Empty Seat Marketing Trigger */}
              <a
                href={whatsappJoinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-400/60 bg-amber-400/10 py-3 px-2 text-center transition-colors hover:bg-amber-400/20"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-300/50 bg-slate-950/80 text-amber-300">
                  <Lock size={14} />
                </div>
                <span className="mt-1.5 text-[11px] font-black text-amber-200">
                  مقعدك هنا
                </span>
              </a>
            </div>
          </div>

          {/* 4 Marketing Pillars: Exercises, Lessons, Tips, Languages */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {MEET_MARKETING_PILLARS.map((item) => {
              const IconComponent = item.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-slate-900/65 p-3.5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-400/25 bg-blue-950/70">
                    <IconComponent size={17} className={item.accent} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-white">{item.title}</h3>
                    <p className="mt-0.5 text-xs leading-5 text-slate-300">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Meeting Control Bar + CTA */}
        <div className="relative flex flex-col justify-between gap-3 border-t border-blue-500/20 bg-slate-950/90 px-4 py-3.5 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center justify-center gap-2 sm:justify-start">
            <button
              type="button"
              onClick={() => setMicMuted((v) => !v)}
              aria-label={micMuted ? "تشغيل الميكروفون" : "كتم الميكروفون"}
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                micMuted
                  ? "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                  : "border-blue-400 bg-blue-600 text-white"
              }`}
            >
              {micMuted ? <MicOff size={16} /> : <Mic size={16} />}
            </button>

            <button
              type="button"
              onClick={() => setCamOff((v) => !v)}
              aria-label={camOff ? "تشغيل الكاميرا" : "إيقاف الكاميرا"}
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                camOff
                  ? "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                  : "border-blue-400 bg-blue-600 text-white"
              }`}
            >
              {camOff ? <VideoOff size={16} /> : <Video size={16} />}
            </button>

            <button
              type="button"
              onClick={() => setHandRaised((v) => !v)}
              aria-label="رفع اليد للمشاركة"
              className={`flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-colors whitespace-nowrap ${
                handRaised
                  ? "border-amber-400 bg-amber-400 text-slate-950"
                  : "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
              }`}
            >
              <Hand size={15} />
              <span>{handRaised ? "يدك مرفوعة" : "بغيت نشارك"}</span>
            </button>
          </div>

          <a
            href={whatsappJoinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 to-amber-300 px-3.5 py-2 text-xs font-black text-slate-950 shadow-sm transition-transform duration-150 hover:brightness-105 active:scale-[0.98] whitespace-nowrap sm:w-auto sm:px-5 sm:text-sm"
          >
            <MessageCircle size={16} />
            <span>سجّل اهتمامك وانضم عبر واتساب</span>
            <ArrowLeft size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}
