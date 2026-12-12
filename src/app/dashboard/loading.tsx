export default function DashboardLoading() {
  return (
    <div className="w-full space-y-4 sm:space-y-6 animate-pulse">
      {/* Esqueleto de Tarjeta Principal / Bienvenida */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-8 space-y-5 shadow-2xs">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2.5 flex-1">
            <div className="h-7 w-48 sm:w-64 bg-gray-200/80 rounded-xl" />
            <div className="h-3.5 w-64 sm:w-96 max-w-full bg-gray-100 rounded-lg" />
          </div>
          <div className="hidden sm:block h-10 w-36 bg-gray-200/70 rounded-xl shrink-0" />
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((k) => (
            <div
              key={k}
              className="p-4 bg-gray-50/90 rounded-2xl border border-gray-100 space-y-2.5"
            >
              <div className="h-3 w-20 bg-gray-200/80 rounded" />
              <div className="h-7 w-14 bg-gray-200 rounded-lg" />
              <div className="h-2.5 w-24 bg-gray-100 rounded" />
            </div>
          ))}
        </div>

        {/* Cuadrícula de Herramientas */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4 pt-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="p-4 sm:p-5 rounded-2xl border border-gray-100 bg-gray-50/50 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl bg-gray-200/80" />
                <div className="w-12 h-4 rounded-full bg-gray-100" />
              </div>
              <div className="space-y-1.5">
                <div className="h-4 w-28 bg-gray-200/80 rounded-md" />
                <div className="h-3 w-full bg-gray-100 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
