import * as React from "react";
import { useLocation } from "react-router-dom";
import FormControl from "@mui/material/FormControl";
import InputAdornment from "@mui/material/InputAdornment";
import OutlinedInput from "@mui/material/OutlinedInput";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import TitleIcon from '@mui/icons-material/Title';
import CategoryIcon from '@mui/icons-material/Category';

export const SearchContext = React.createContext({
    searchTerm: '',
    setSearchTerm: () => { },
    searchType: 'title',
    setSearchType: () => { },
    statusFilter: 'all',
    setStatusFilter: () => { },
});

export function useSearch() {
    return React.useContext(SearchContext);
}

export function SearchProvider({ children }) {
    const [searchTerm, setSearchTerm] = React.useState('');
    const [searchType, setSearchType] = React.useState('title');
    const [statusFilter, setStatusFilter] = React.useState('all');

    return (
        <SearchContext.Provider value={{ searchTerm, setSearchTerm, searchType, setSearchType, statusFilter, setStatusFilter }}>
            {children}
        </SearchContext.Provider>
    );
}

export default function Search() {
    const location = useLocation();
    const { searchTerm, setSearchTerm, searchType, setSearchType, statusFilter, setStatusFilter } = useSearch();
    const [anchorEl, setAnchorEl] = React.useState(null);
    const inputRef = React.useRef(null);
    const formRef = React.useRef(null);
    const menuOpen = Boolean(anchorEl);

    if (location.pathname === "/profile") {
        return null;
    }

    const handleSearchChange = (event) => {
        setSearchTerm(event.target.value.toLowerCase());
    };

    const handleSearchFocus = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
        // Focus input after menu closes
        setTimeout(() => {
            if (inputRef.current) {
                inputRef.current.focus();
            }
        }, 50);
    };

    const handleFilterSelect = (type) => {
        setSearchType(type);
        setSearchTerm('');
        setAnchorEl(null);
        // Focus input after selection
        setTimeout(() => {
            if (inputRef.current) {
                inputRef.current.focus();
            }
        }, 50);
    };

    const handleChipClick = (e) => {
        e.stopPropagation();
        e.preventDefault();
        setAnchorEl(formRef.current);
    };

    const getFilterLabel = () => {
        return searchType === 'title' ? 'Title' : 'Category';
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
                ref={formRef}
                sx={{
                    width: { xs: "100%", md: "400px" },
                    order: { xs: 1, md: 2 }
                }}
                variant="outlined"
            >
                <OutlinedInput
                    size="small"
                    id="search"
                    inputRef={inputRef}
                    value={searchTerm}
                    onChange={handleSearchChange}
                    placeholder={`Search by ${searchType}...`}
                    sx={{
                        backgroundColor: "#1e2a3a",
                        borderRadius: "50px",
                        height: '42px',
                        transition: 'all 0.3s ease',
                        '& .MuiOutlinedInput-notchedOutline': {
                            borderColor: 'rgba(255,255,255,0.2)',
                            borderWidth: '1px',
                        },
                        '&:hover .MuiOutlinedInput-notchedOutline': {
                            borderColor: 'rgba(255,255,255,0.4)',
                        },
                        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                            borderColor: '#3daa4a',
                            borderWidth: '2px',
                        },
                        '& .MuiInputBase-input': {
                            py: 1,
                            px: 1,
                            color: '#fff',
                            '&::placeholder': {
                                color: 'rgba(255,255,255,0.6)',
                                opacity: 1,
                            },
                        },
                    }}
                    startAdornment={
                        <InputAdornment position="start" sx={{ color: "rgba(255,255,255,0.7)", pl: 0.5, gap: 0.5 }}>
                            <SearchRoundedIcon sx={{ mr: 0.5 }} />
                            <Chip
                                label={getFilterLabel()}
                                size="small"
                                sx={{
                                    backgroundColor: '#3a4a5a !important',
                                    color: '#fff',
                                    fontWeight: 600,
                                    fontSize: '0.7rem',
                                    height: '24px',
                                    minWidth: '70px',
                                    borderRadius: '12px',
                                    cursor: 'pointer',
                                    transition: 'all 0.25s ease',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                                    border: '1px solid rgba(255,255,255,0.15)',
                                    '&:hover': {
                                        background: 'linear-gradient(135deg, #2196f3 0%, #1976d2 100%) !important',
                                        boxShadow: '0 4px 12px rgba(33, 150, 243, 0.4)',
                                        transform: 'scale(1.05)',
                                        border: '1px solid rgba(255,255,255,0.2)',
                                    },
                                }}
                                onClick={handleChipClick}
                            />
                        </InputAdornment>
                    }
                    inputProps={{
                        "aria-label": "search",
                    }}
                />

                <Menu
                    anchorEl={anchorEl}
                    open={menuOpen}
                    onClose={handleMenuClose}
                    anchorOrigin={{
                        vertical: 'bottom',
                        horizontal: 'left',
                    }}
                    transformOrigin={{
                        vertical: 'top',
                        horizontal: 'left',
                    }}
                    PaperProps={{
                        sx: {
                            bgcolor: "#1e2a3a !important",
                            color: "white",
                            border: "1px solid rgba(255,255,255,0.2)",
                            borderRadius: 2,
                            marginTop: 1,
                            minWidth: '200px',
                            "& .MuiMenuItem-root": {
                                "&:hover": {
                                    bgcolor: "rgba(255,255,255,0.1)",
                                },
                                "&.Mui-selected": {
                                    bgcolor: "rgba(61, 170, 74, 0.3)",
                                    "&:hover": {
                                        bgcolor: "rgba(61, 170, 74, 0.4)",
                                    }
                                }
                            },
                            "& .MuiList-root": {
                                padding: 0
                            }
                        }
                    }}
                >
                    <Typography
                        variant="caption"
                        sx={{
                            px: 2,
                            py: 1.5,
                            display: 'block',
                            color: 'rgba(255,255,255,0.5)',
                            fontWeight: 600,
                            textTransform: 'uppercase',
                            letterSpacing: 0.5,
                            borderBottom: '1px solid rgba(255,255,255,0.1)',
                        }}
                    >
                        Search by
                    </Typography>
                    <MenuItem
                        onClick={() => handleFilterSelect('title')}
                        selected={searchType === 'title'}
                        sx={{ gap: 1.5, py: 1.5 }}
                    >
                        <TitleIcon sx={{ color: '#3daa4a' }} />
                        <Typography sx={{ fontWeight: 500 }}>Title</Typography>
                    </MenuItem>
                    <MenuItem
                        onClick={() => handleFilterSelect('category')}
                        selected={searchType === 'category'}
                        sx={{ gap: 1.5, py: 1.5 }}
                    >
                        <CategoryIcon sx={{ color: '#2196f3' }} />
                        <Typography sx={{ fontWeight: 500 }}>Category</Typography>
                    </MenuItem>
                </Menu>
            </FormControl>
        </Box>
    );
}