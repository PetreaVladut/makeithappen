import * as React from "react";
import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";

import LogoImage from "../../../Assets/logo.png";

const StyledLogo = styled("img")({
  width: "100%",
  height: "auto",
  display: "block",
  objectFit: "contain",
  pointerEvents: "none",
  userSelect: "none",
  borderRadius: "8px",
  // Make logo white (same as landing page)
  filter: "brightness(0) invert(1)",
});

export default function SelectContent() {
  return (
    <Box
      sx={{
        width: "90%",
        padding: "12px",
        boxSizing: "border-box",
      }}
    >
      <StyledLogo src={LogoImage} alt="Logo" draggable={false} />
    </Box>
  );
}
