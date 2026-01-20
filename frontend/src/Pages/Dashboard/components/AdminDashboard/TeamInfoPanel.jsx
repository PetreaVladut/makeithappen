import React, { useEffect, useState } from 'react';
import { Box, Typography, Chip, Avatar, Stack, CircularProgress, Tooltip } from '@mui/material';
import { authFetch } from '../../../Auth/Utilities/authFetch';

export default function TeamInfoPanel({ projectId, showMeta = false }) {
    const [teamData, setTeamData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!projectId) return;
        setLoading(true);
        authFetch(`/teams/by-project/${projectId}/`, { method: 'GET' })
            .then((res) => res.ok ? res.json() : Promise.reject(res))
            .then((data) => setTeamData(data))
            .catch(() => setTeamData(null))
            .finally(() => setLoading(false));
    }, [projectId]);

    if (loading) return <CircularProgress size={20} />;
    if (!teamData) return <Typography variant="body2">No team assigned.</Typography>;

    return (
        <Box mt={1}>
            <Typography variant="subtitle2">Team: {teamData.name}</Typography>
            {showMeta && (
                <Typography variant="caption" color="text.secondary" mb={1}>
                    Created on: {new Date(teamData.created_at).toLocaleDateString()}
                </Typography>
            )}
            <Stack direction="row" spacing={1} mt={1} flexWrap="wrap">
                {teamData.members.map((member) => (
                    <Tooltip
                        key={member.id}
                        title={
                            member.is_leader
                                ? 'Team Leader'
                                : member.is_founder
                                    ? 'Founder'
                                    : 'Member'
                        }
                    >
                        <Chip
                            avatar={<Avatar>{member.username.charAt(0).toUpperCase()}</Avatar>}
                            label={
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    {member.username}
                                    {member.is_leader && <WorkspacePremiumIcon sx={{ fontSize: 14, color: '#ffd700' }} />}
                                    {member.is_founder && <StarIcon sx={{ fontSize: 14, color: '#ffc107' }} />}
                                </Box>
                            }
                            variant="outlined"
                        />
                    </Tooltip>
                ))}
            </Stack>
        </Box>
    );
}