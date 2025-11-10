import { useMemo } from 'react';

export default function useProjectStats(projects, industryMap = {}) {
    const stats = useMemo(() => {
        if (!projects.length || !Object.keys(industryMap).length) {
            return {
                pieData: [],
                industryChartData: [],
                lineChartData: [],
            };
        }

        const pieData = [
            {
                name: 'Accepted',
                value: projects.filter(p => p.enable_disable === true && p.isPending === false).length
            },
            {
                name: 'Rejected',
                value: projects.filter(p => p.enable_disable === false && p.isPending === false).length
            },
            {
                name: 'Pending',
                value: projects.filter(p => p.enable_disable === false && p.isPending === true).length
            },
        ];

        const industryCounts = {};
        for (const p of projects) {
            const industryId = p.industrie;
            const label = industryMap[industryId] || `Industry ${industryId}`;
            industryCounts[label] = (industryCounts[label] || 0) + 1;
        }

        const industryChartData = Object.entries(industryCounts).map(([name, value]) => ({
            name,
            value,
        }));

        const startDateCounts = projects.reduce((acc, p) => {
            acc[p.data_inceput] = (acc[p.data_inceput] || 0) + 1;
            return acc;
        }, {});

        const lineChartData = Object.entries(startDateCounts)
            .map(([date, count]) => ({ date, count }))
            .sort((a, b) => new Date(a.date) - new Date(b.date));

        return { pieData, industryChartData, lineChartData };
    }, [projects, industryMap]);

    return stats;
}