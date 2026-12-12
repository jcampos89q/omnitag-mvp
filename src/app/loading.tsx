export default function RootLoading() {
  return (
    <div className="min-h-dvh bg-gray-50 flex flex-col items-center justify-center p-6">
      <div className="flex flex-col items-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-white shadow-md border border-gray-100 flex items-center justify-center p-2.5 animate-pulse">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon-192x192.png"
            alt="OmniTag"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full w-1/2 bg-purple-600 rounded-full animate-pulse" />
        </div>
      </div>
    </div>
  )
}
