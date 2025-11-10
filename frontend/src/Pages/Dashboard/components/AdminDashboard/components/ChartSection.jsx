import React from 'react';
import {
    PieChart, Pie, Cell, Tooltip as RechartsTooltip,
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    LineChart, Line, Legend,
    ResponsiveContainer
} from 'recharts';
import { Box, Typography, Card } from '@mui/material';

const COLORS = ['#00C49F', '#FF8042', '#8884d8'];

export default function ChartSection({ pieData, industryChartData, lineChartData, onBarClick }) {
    return (
        <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: '1fr 2fr' }} gap={4} mb={4}>
            <Card elevation={3} sx={{ p: 2 }}>
                <Typography variant="h6" gutterBottom>Project Status</Typography>
                <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                        <Pie dataKey="value" data={pieData} label outerRadius={70}>
                            {pieData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <RechartsTooltip />
                    </PieChart>
                </ResponsiveContainer>
            </Card>

            <Card elevation={3} sx={{ p: 2 }}>
                <Typography variant="h6" gutterBottom>Projects per Industry</Typography>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                        data={industryChartData}
                        margin={{ top: 20, right: 20, left: 0, bottom: 40 }}
                        onClick={(e) => {
                            if (e && e.activeLabel) onBarClick(e.activeLabel);
                        }}
                    >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" angle={-25} textAnchor="end" interval={0} height={60} />
                        <YAxis />
                        <RechartsTooltip />
                        <Bar dataKey="value" fill="#8884d8" />
                    </BarChart>
                </ResponsiveContainer>
            </Card>

            <Card elevation={3} sx={{ p: 2, gridColumn: '1 / -1' }}>
                <Typography variant="h6" gutterBottom>Projects Started Over Time</Typography>
                <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={lineChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis allowDecimals={false} />
                        <RechartsTooltip />
                        <Legend />
                        <Line type="monotone" dataKey="count" stroke="#82ca9d" strokeWidth={2} />
                    </LineChart>
                </ResponsiveContainer>
            </Card>
        </Box>
    );
}