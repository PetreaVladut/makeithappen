import { Box, Button, IconButton, useMediaQuery } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useLocation } from "react-router-dom";
import { useTheme } from "@mui/material/styles";

const TopBarButtons = ({ activeTab, setActiveTab, onClose, isOwner, isAdmin, isSubAdmin, hideParticipantsTab = false }) => {
  const { pathname } = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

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
        position: "relative",
        background: "linear-gradient(to right, #C7DA2C, #33A749)",
        px: 2,
        py: { xs: 1, sm: 2 },
        borderBottomLeftRadius: 10,
        borderBottomRightRadius: 10,
        boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 1,
        }}
      >
        {isMobile ? (
          <>
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                gap: { xs: 0.5, sm: 1.5 },
                mb: 1,
                flexWrap: "wrap",
              }}
            >
              {tabs.slice(0, 2).map((tab) => (
                <Button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  variant="outlined"
                  sx={buttonStyle(tab, activeTab, true)}
                >
                  {tab.label}
                </Button>
              ))}
            </Box>
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                gap: { xs: 0.5, sm: 1.5 },
              }}
            >
              {tabs.slice(2).map((tab) => (
                <Button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  variant="outlined"
                  sx={buttonStyle(tab, activeTab, true)}
                >
                  {tab.label}
                </Button>
              ))}
            </Box>
          </>
        ) : (
          <Box sx={{ display: "flex", justifyContent: "center", gap: 2 }}>
            {tabs.map((tab) => (
              <Button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                variant="outlined"
                sx={buttonStyle(tab, activeTab, false)}
              >
                {tab.label}
              </Button>
            ))}
          </Box>
        )}
      </Box>

      <IconButton
        onClick={onClose}
        sx={{
          position: "absolute",
          top: { xs: 4, sm: 8 },
          right: { xs: 4, sm: 8 },
          bgcolor: "#1e4e27",
          color: "white",
          width: { xs: 28, sm: 40 },
          height: { xs: 28, sm: 40 },
          padding: 0,
          "& svg": {
            fontSize: { xs: 16, sm: 24 },
          },
          "&:hover": {
            bgcolor: "#b91c1c",
          },
          transition: "background-color 0.2s ease-in-out",
        }}
      >
        <CloseIcon />
      </IconButton>
    </Box>
  );
};

const buttonStyle = (tab, activeTab, isMobile) => ({
  borderRadius: 99,
  minWidth: isMobile ? 100 : 130,
  height: isMobile ? 34 : 45,
  fontSize: isMobile ? "0.75rem" : "1rem",
  px: isMobile ? 2 : 3,
  fontWeight: "bold",
  backgroundColor: activeTab === tab.key ? "#1e4e27" : "#2f4f3a",
  color: activeTab === tab.key ? "#ffffff" : "rgba(255,255,255,0.85)",
  border: activeTab === tab.key
    ? "2px solid #1e4e27"
    : "1px solid rgba(255,255,255,0.3)",
  boxShadow: activeTab === tab.key ? 2 : "none",
  transition: "all 0.2s ease-in-out",
  "&:hover": {
    backgroundColor: activeTab === tab.key ? "#1a3e20" : "#3a5c47",
  },
});

export default TopBarButtons;
