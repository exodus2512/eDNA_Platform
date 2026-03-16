import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

interface TaxonomicData {
  name?: string;
  value?: number;
  genus?: string;
  abundance?: number;
}

interface TaxonomyChartProps {
  data: TaxonomicData[];
}

const COLORS = [
  'hsl(217, 91%, 35%)',
  'hsl(177, 70%, 30%)',
  'hsl(25, 95%, 53%)',
  'hsl(142, 76%, 36%)',
  'hsl(262, 83%, 58%)',
  'hsl(31, 81%, 56%)',
  'hsl(349, 89%, 60%)',
  'hsl(142, 69%, 58%)',
];

export default function TaxonomyChart({ data }: TaxonomyChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <i className="fas fa-chart-pie text-4xl mb-3"></i>
          <p>No taxonomic data available</p>
        </div>
      </div>
    );
  }

  // Use name/value directly (already aggregated by genus from backend)
  const chartData = data
    .map(item => ({
      name: item.name || item.genus || 'Unknown',
      value: item.value ?? item.abundance ?? 0,
    }))
    .filter(item => item.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const totalSequences = chartData.reduce((sum, d) => sum + d.value, 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0];
      const pct = totalSequences > 0 ? ((item.value / totalSequences) * 100).toFixed(1) : '0';
      return (
        <div className="bg-card p-3 border border-border rounded-lg shadow-md">
          <p className="font-semibold text-sm">{item.payload.name}</p>
          <p className="text-sm text-muted-foreground">Sequences: {item.value.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground">Relative: {pct}%</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-64" data-testid="taxonomy-chart">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
            animationBegin={0}
            animationDuration={800}
          >
            {chartData.map((_, index) => (
              <Cell
                key={`cell-${index}`}
                fill={COLORS[index % COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value) => (
              <span className="text-sm">{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
