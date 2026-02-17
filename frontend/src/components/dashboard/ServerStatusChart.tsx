import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';

interface ServerStatusChartProps {
    activeCount: number;
    inactiveCount: number;
}

export default function ServerStatusChart({ activeCount, inactiveCount }: ServerStatusChartProps) {
    const data = [
        { name: 'Active', value: activeCount, color: '#4ade80' },
        { name: 'Inactive', value: inactiveCount, color: '#94a3b8' },
    ];

    if (activeCount === 0 && inactiveCount === 0) {
        return (
            <div className="h-64 flex items-center justify-center text-slate-500">
                No server status data available
            </div>
        );
    }

    return (
        <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#334155" />
                    <XAxis type="number" hide />
                    <YAxis
                        dataKey="name"
                        type="category"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#cbd5e1' }}
                    />
                    <Tooltip
                        cursor={{ fill: 'transparent' }}
                        contentStyle={{
                            backgroundColor: 'rgba(15, 23, 42, 0.9)',
                            borderColor: '#334155',
                            color: '#f8fafc',
                            borderRadius: '0.5rem'
                        }}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={32}>
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
