import * as React from "react";
import Button from "@mui/material/Button";
import CssBaseline from "@mui/material/CssBaseline";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import MuiCard from "@mui/material/Card";
import { styled } from "@mui/material/styles";
import { useNavigate } from "react-router-dom"; // Pentru redirecționare
import AppTheme from "../../../Customization/shared-theme/AppTheme";
import ColorModeSelect from "../../../Customization/shared-theme/ColorModeSelect";

const Card = styled(MuiCard)(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  alignSelf: "center",
  width: "100%",
  padding: theme.spacing(4),
  gap: theme.spacing(2),
  margin: "auto",
  boxShadow:
      "hsla(220, 30%, 5%, 0.05) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px",
  [theme.breakpoints.up("sm")]: {
    width: "450px",
  },
  ...theme.applyStyles("dark", {
    boxShadow:
        "hsla(220, 30%, 5%, 0.5) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px",
  }),
}));

const SuccessContainer = styled(Stack)(({ theme }) => ({
  height: "100%",
  minHeight: "100vh",
  padding: theme.spacing(2),
  overflowY: "auto",
  backgroundImage:
      "radial-gradient(ellipse at 50% 50%, hsl(210, 100%, 97%), hsl(0, 0%, 100%))",
  backgroundRepeat: "no-repeat",
  backgroundSize: "cover",
  backgroundPosition: "center center",
  ...theme.applyStyles("dark", {
    backgroundImage:
        "radial-gradient(at 50% 50%, hsla(210, 100%, 16%, 0.5), hsl(220, 30%, 5%))",
  }),
  [theme.breakpoints.up("sm")]: {
    padding: theme.spacing(4),
  },
}));

export default function RegistrationSuccess() {
  const navigate = useNavigate(); // Hook-ul pentru navigare

  return (
      <AppTheme>
        <CssBaseline enableColorScheme />
        <ColorModeSelect sx={{ position: "fixed", top: "1rem", right: "1rem" }} />
        <SuccessContainer
            direction="column"
            justifyContent="center"
            alignItems="center"
        >
          <Card variant="outlined">
            <Typography
                component="h1"
                variant="h4"
                sx={{
                  width: "100%",
                  fontSize: "clamp(2rem, 10vw, 2.15rem)",
                  textAlign: "center",
                }}
            >
              Registration Successful!
            </Typography>
            <Typography
                variant="body1"
                sx={{ textAlign: "center", marginBottom: 3 }}
            >
              Your account has been successfully created. You can now log in and
              start using the platform.
            </Typography>
            <Button
                fullWidth
                variant="contained"
                onClick={() => navigate("/login")}
            >
              Go to Login
            </Button>
          </Card>
        </SuccessContainer>
      </AppTheme>
  );
}
