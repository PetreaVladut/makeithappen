import React from "react";
import Stack from "@mui/material/Stack";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Badge from "@mui/material/Badge";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";

import NavbarBreadcrumbs from "./NavbarBreadcrumbs.jsx";
import CustomDatePicker from "./CustomDatePicker.jsx";
import ColorModeIconDropdown from "../../../Customization/shared-theme/ColorModeIconDropdown.jsx";
import Search from "./Search.jsx";

export default function Header({ title }) {
    const [anchorEl, setAnchorEl] = React.useState(null);
    const open = Boolean(anchorEl);

    const handleOpenMenu = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleCloseMenu = () => {
        setAnchorEl(null);
    };

    return (
        <Stack
            direction="row"
            sx={{
                display: { xs: "none", md: "flex" },
                width: "100%",
                alignItems: { xs: "flex-start", md: "center" },
                justifyContent: "space-between",
                maxWidth: { sm: "100%", md: "1700px" },
                pt: 1.5,
            }}
            spacing={2}
        >
            <NavbarBreadcrumbs title={title} />

            <Stack direction="row" sx={{ gap: 1 }}>
                <Search />
                <CustomDatePicker />

                {/* Notification Button + Menu */}
                <IconButton
                    color="inherit"
                    onClick={handleOpenMenu}
                    aria-label="Open notifications"
                >
                    <Badge badgeContent={3} color="error">
                        <NotificationsRoundedIcon />
                    </Badge>
                </IconButton>
                <Menu
                    anchorEl={anchorEl}
                    open={open}
                    onClose={handleCloseMenu}
                    anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                    transformOrigin={{ vertical: "top", horizontal: "right" }}
                >
                    <MenuItem disabled>No new notifications</MenuItem>
                </Menu>

                <ColorModeIconDropdown />
            </Stack>
        </Stack>
    );
}
