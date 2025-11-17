type DashboardHeaderProps = {
  firstName?: string
}

export default function DashboardHeader({ firstName }: DashboardHeaderProps) {
  return (
    <div className="mb-8">
      <h1 className="text-4xl md:text-5xl font-black text-white mb-4">
        Your <span className="text-cyan-400">Dashboard</span>
      </h1>
      <p className="text-xl text-gray-400">
        Welcome back, {firstName || 'there'}! 👋
      </p>
    </div>
  )
}
