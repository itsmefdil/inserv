interface StatCardProps {
    title: string;
    value: number;
    icon: React.ReactNode;
    color: 'indigo' | 'purple' | 'green' | 'red' | 'amber' | 'slate';
}

const colorClasses = {
    indigo: 'bg-gray-600/10 text-gray-400 border-gray-600/30',
    purple: 'bg-gray-600/10 text-gray-400 border-gray-600/30',
    green: 'bg-green-500/10 text-green-400 border-green-500/30',
    red: 'bg-red-500/10 text-red-400 border-red-500/30',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    slate: 'bg-slate-500/10 text-slate-400 border-slate-500/30',
};

export default function StatCard({ title, value, icon, color }: StatCardProps) {
    return (
        <div className="glass-light rounded-xl p-6 transition-all duration-300 hover:scale-105">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-slate-400 text-sm">{title}</p>
                    <p className="text-3xl font-bold text-white mt-1">{value}</p>
                </div>
                <div className={`p-3 rounded-xl border ${colorClasses[color]}`}>
                    {icon}
                </div>
            </div>
        </div>
    );
}
