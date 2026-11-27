export default function LoadingVCard() {
  return (
    <div className="min-h-screen py-8 sm:py-14 px-3 sm:px-6 lg:px-8 flex flex-col items-center justify-center bg-slate-50">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden border border-black/5 animate-pulse">
        <div className="h-36 sm:h-44 bg-slate-200 relative">
          <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full bg-slate-300 border-4 border-white shadow-md" />
        </div>
        <div className="pt-16 pb-6 px-6 sm:px-8 flex flex-col items-center space-y-3 border-b border-black/5">
          <div className="h-7 w-48 bg-slate-200 rounded-lg" />
          <div className="h-4 w-32 bg-slate-100 rounded-md" />
          <div className="h-3 w-64 bg-slate-100 rounded-md mt-2" />
        </div>
        <div className="p-6 sm:p-8 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="h-12 bg-slate-200 rounded-xl" />
            <div className="h-12 bg-slate-200 rounded-xl" />
          </div>
          <div className="h-12 bg-slate-300 rounded-xl" />
          <div className="h-12 bg-slate-100 rounded-xl" />
        </div>
      </div>
    </div>
  )
}
