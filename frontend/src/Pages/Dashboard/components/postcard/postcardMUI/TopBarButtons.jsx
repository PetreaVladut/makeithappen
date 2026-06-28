import { Box, Button, IconButton, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useLocation } from "react-router-dom";

const TopBarButtons = ({ activeTab, setActiveTab, onClose, isOwner, isAdmin, isSubAdmin, hideParticipantsTab = false, title = "Challenge" }) => {
  const { pathname } = useLocation();

  const tabs = [
    { key: "about", label: "About" },
    { key: "members", label: "Apply" },
    ...(!hideParticipantsTab && (pathname === "/my-ideas" || isOwner || isAdmin || isSubAdmin)
      ? [{ key: "participants", label: "View participants" }]
      : []),
  ];

  return (
    <Box
      sx={{
        width: "100%",
        backgroundColor: "#0a1220",
        px: { xs: 1.25, sm: 2 },
        py: { xs: 1, sm: 1.25 },
        borderBottom: "1px solid rgba(255,255,255,0.1)",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          flexWrap: "wrap",
        }}
      >
        <Typography
          variant="subtitle1"
          sx={{
            color: "#ffffff",
            fontWeight: 700,
            minWidth: 0,
            flex: 1,
            lineHeight: 1.25,
            pr: 2,
            textAlign: "left",
            textOverflow: "ellipsis",
            overflow: "hidden",
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </Typography>

        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: { xs: 0.6, sm: 0.9 }, flexWrap: "wrap" }}>
          {tabs.map((tab) => (
            <Button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              variant={tab.key === "members" || activeTab === tab.key ? "contained" : "outlined"}
              color={tab.key === "members" ? "success" : "primary"}
              size="small"
              sx={tab.key === "members" ? {
                fontWeight: 800,
                px: { xs: 1.8, sm: 2.4 },
                boxShadow: "0 0 0 1px rgba(255,255,255,0.18), 0 6px 14px rgba(61,170,74,0.35)",
              } : undefined}
            >
              {tab.label}
            </Button>
          ))}

          <IconButton
            onClick={onClose}
            color="primary"
            size="small"
          >
            <CloseIcon />
          </IconButton>
        </Box>
      </Box>
    </Box>
  );
};

export default TopBarButtons;
