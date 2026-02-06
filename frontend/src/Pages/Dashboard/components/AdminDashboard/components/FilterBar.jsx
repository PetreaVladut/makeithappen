import React from 'react';
import {
    Stack, ToggleButtonGroup, ToggleButton, TextField,
    Button, Autocomplete, Slider, Box, MenuItem, FormControl, Select, InputLabel
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import { API_BASE } from '../../../../Auth/Utilities/contants.js';

export default function FilterBar({
                                      filter, setFilter,
                                      searchQuery, setSearchQuery,
                                      selectedIds, handleBulkAction,
                                      industryFilter, setIndustryFilter,
                                      dateRange, setDateRange,
                                      teamSizeRange, setTeamSizeRange,
                                      industryMap,
                                      sortOption, setSortOption,
                                      isReadOnlyAdmin = false,
                                  }) {
    const industryOptions = Object.entries(industryMap).map(([id, label]) => ({ id: parseInt(id), label }));

    return (
        <Stack direction="column" spacing={2} mb={3}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="center">
                <ToggleButtonGroup
                    value={filter}
                    exclusive
                    onChange={(e, newVal) => newVal !== null && setFilter(newVal)}
                    aria-label="Project status filter"
                >
                    <ToggleButton value="all">All</ToggleButton>
                    <ToggleButton value="pending">Pending</ToggleButton>
                    <ToggleButton value="accepted">Accepted</ToggleButton>
                    <ToggleButton value="rejected">Rejected</ToggleButton>
                </ToggleButtonGroup>

                <TextField
                    size="small"
                    label="Search"
                    variant="outlined"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />

                <FormControl size="small">
                    <InputLabel>Sort By</InputLabel>
                    <Select
                        value={sortOption}
                        label="Sort By"
                        onChange={(e) => setSortOption(e.target.value)}
                        sx={{ width: 160 }}
                    >
                        <MenuItem value="recent">Most Recent</MenuItem>
                        <MenuItem value="active">Most Active</MenuItem>
                        <MenuItem value="alpha">Alphabetical</MenuItem>
                    </Select>
                </FormControl>

                <Button variant="outlined" href={`${API_BASE}/posts/export-csv/`} target="_blank">Export CSV</Button>
                {!isReadOnlyAdmin && selectedIds.length > 0 && (
                    <>
                        <Button color="success" variant="contained" onClick={() => handleBulkAction("accept")}>Bulk Accept</Button>
                        <Button color="error" variant="outlined" onClick={() => handleBulkAction("reject")}>Bulk Reject</Button>
                    </>
                )}
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="center">
                <Autocomplete
                    size="small"
                    options={industryOptions}
                    getOptionLabel={(option) => option.label}
                    value={industryFilter}
                    onChange={(e, newVal) => setIndustryFilter(newVal)}
                    isOptionEqualToValue={(option, value) => option.id === value.id}
                    renderInput={(params) => <TextField {...params} label="Industry" variant="outlined" />}
                    sx={{ width: 200 }}
                />

                <DatePicker
                    label="Start Date"
                    value={dateRange[0]}
                    onChange={(newVal) => setDateRange([newVal, dateRange[1]])}
                    slotProps={{ textField: { size: 'small' } }}
                />

                <DatePicker
                    label="End Date"
                    value={dateRange[1]}
                    onChange={(newVal) => setDateRange([dateRange[0], newVal])}
                    slotProps={{ textField: { size: 'small' } }}
                />

                <Box width={200}>
                    <Slider
                        value={teamSizeRange}
                        onChange={(e, newValue) => setTeamSizeRange(newValue)}
                        valueLabelDisplay="auto"
                        min={0}
                        max={10}
                        marks
                    />
                </Box>
            </Stack>
        </Stack>
    );
}