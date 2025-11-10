import * as React from "react";
import CssBaseline from "@mui/material/CssBaseline";
import ColorModeSelect from "../../../Customization/shared-theme/ColorModeSelect.jsx";
import AppTheme from "../../../Customization/shared-theme/AppTheme.jsx";
import SignInCard from "./components/SignInCard.jsx";
import Content from "./components/Content.jsx";
import AnimatedBackground from "../../shared/AnimatedBackground.jsx";
import { Stack } from "@mui/material";
import { motion } from "framer-motion";

export default function SignInSide(props) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
        >
            <AppTheme {...props}>
                <CssBaseline enableColorScheme />
                <ColorModeSelect
                    sx={{ position: "fixed", top: "1rem", right: "1rem", zIndex: 9999 }}
                />
                <AnimatedBackground>
                    <Stack
                        direction={{ xs: "column-reverse", md: "row" }}
                        alignItems="center"
                        justifyContent="center"
                        spacing={{ xs: 6, md: 12 }}
                        sx={{ width: "100%", maxWidth: "1200px", px: 2 }}
                    >
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, ease: "easeOut" }}
                        >
                            <Content />
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
                        >
                            <SignInCard />
                        </motion.div>
                    </Stack>
                </AnimatedBackground>
            </AppTheme>
        </motion.div>

    );
}
