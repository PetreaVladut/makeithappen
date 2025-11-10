import * as React from "react";
import { useLocation } from "react-router-dom";
import FormControl from "@mui/material/FormControl";
import InputAdornment from "@mui/material/InputAdornment";
import OutlinedInput from "@mui/material/OutlinedInput";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

export const SearchContext = React.createContext({
    searchTerm: '',
    setSearchTerm: () => {},
    statusFilter: 'all',
    setStatusFilter: () => {},
});

export function useSearch() {
    return React.useContext(SearchContext);
}

export function SearchProvider({ children }) {
    const [searchTerm, setSearchTerm] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState('all');

    return (
        <SearchContext.Provider value={{ searchTerm, setSearchTerm, statusFilter, setStatusFilter }}>
            {children}
        </SearchContext.Provider>
    );
}

export default function Search() {
    const location = useLocation();
    const { searchTerm, setSearchTerm, statusFilter, setStatusFilter } = useSearch();

    if (location.pathname === "/profile") {
        return null;
    }

    const handleSearchChange = (event) => {
        setSearchTerm(event.target.value.toLowerCase());
    };

    return (
        <Box sx={{
            display: 'flex',
            gap: 2,
            alignItems: 'center',
            width: '100%',
            justifyContent: { xs: 'center', md: 'flex-end' },
            flexDirection: { xs: 'column', md: 'row' }
        }}>
            {location.pathname === "/my-ideas" && (
                <ToggleButtonGroup
                    value={statusFilter}
                    exclusive
                    onChange={(e, newValue) => newValue && setStatusFilter(newValue)}
                    aria-label="project status filter"
                    size="small"
                    sx={{
                        order: { xs: 2, md: 1 },
                        bgcolor: 'background.paper',
                        '& .MuiToggleButton-root': {
                            px: 2,
                            py: 0.5,
                        },
                        '& .MuiToggleButton-root.Mui-selected': {
                            bgcolor: (theme) =>
                                statusFilter === 'accepted' ? 'success.main' :
                                    statusFilter === 'pending' ? 'warning.main' :
                                        statusFilter === 'rejected' ? 'error.main' :
                                            'primary.main',
                            color: 'white',
                            '&:hover': {
                                bgcolor: (theme) =>
                                    statusFilter === 'accepted' ? 'success.dark' :
                                        statusFilter === 'pending' ? 'warning.dark' :
                                            statusFilter === 'rejected' ? 'error.dark' :
                                                'primary.dark',
                            }
                        }
                    }}
                >
                    <ToggleButton value="all">All</ToggleButton>
                    <ToggleButton value="accepted">Published</ToggleButton>
                    <ToggleButton value="pending">Pending</ToggleButton>
                    <ToggleButton value="rejected">Rejected</ToggleButton>
                </ToggleButtonGroup>
            )}

            <FormControl
                sx={{
                    width: { xs: "100%", md: "25ch" },
                    order: { xs: 1, md: 2 }
                }}
                variant="outlined"
            >
                <OutlinedInput
                    size="small"
                    id="search"
                    value={searchTerm}
                    onChange={handleSearchChange}
                    placeholder="Search..."
                    sx={{
                        bgcolor: 'background.paper',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        '&:hover': {
                            boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
                        },
                        transition: 'box-shadow 0.2s ease-in-out',
                        height: '32px',
                        '& .MuiOutlinedInput-notchedOutline': {
                            border: 'none'
                        },
                        '&:hover .MuiOutlinedInput-notchedOutline': {
                            border: 'none'
                        },
                        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                            border: 'none'
                        },
                        '& .MuiInputBase-input': {
                            py: 0.5,
                            px: 1,
                        }
                    }}
                    startAdornment={
                        <InputAdornment position="start" sx={{ color: "text.primary", pl: 1 }}>
                            <SearchRoundedIcon fontSize="small" />
                        </InputAdornment>
                    }
                    inputProps={{
                        "aria-label": "search",
                    }}
                />
            </FormControl>
        </Box>
    );
}