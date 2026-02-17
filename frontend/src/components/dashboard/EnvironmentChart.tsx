import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import type { Environment } from '../../types';

interface EnvironmentChartProps {
    data: Record<Environment, number>;
}

const COLORS = {
    dev: '#4ade80',      // green-400
    staging: '#fbbf24',  // amber-400
    production: '#f87171' // red-400
};

export default function EnvironmentChart({ data }: EnvironmentChartProps) {
    const chartData = Object.entries(data).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value
    })).filter(item => item.value > 0);

    // If no data, show empty state
    if (chartData.length === 0) {
        return (
            <div className="h-64 flex items-center justify-center text-slate-500">
                No environment data available
            </div>
        );
    }

    return (
        <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                    >
                        {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[entry.name.toLowerCase() as Environment] || '#cbd5e1'} />
                        ))}
                    </Pie>
                    <Tooltip
                        contentStyle={{
                            backgroundColor: 'rgba(15, 23, 42, 0.9)',
                            borderColor: '#334155',
                            color: '#f8fafc',
                            borderRadius: '0.5rem'
                        }}
                    />
                    <Legend />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}
