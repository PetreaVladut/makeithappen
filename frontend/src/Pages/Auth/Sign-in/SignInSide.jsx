import * as React from "react";
import CssBaseline from "@mui/material/CssBaseline";

import AppTheme from "../../../Customization/shared-theme/AppTheme.jsx";
import SignInCard from "./components/SignInCard.jsx";
import Content from "./components/Content.jsx";
import AnimatedBackground from "../../shared/AnimatedBackground.jsx";
import { Box, Stack } from "@mui/material";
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

                <AnimatedBackground>
                    <Stack
                        direction={{ xs: "column-reverse", md: "row" }}
                        alignItems={{ xs: "stretch", md: "center" }}
                        justifyContent="center"
                        spacing={{ xs: 6, md: 12 }}
                        sx={{ width: "100%", maxWidth: "1200px", px: { xs: 0, md: 2 }, pt: { xs: 3, md: 0 }, pb: { xs: 3, md: 0 } }}
                    >
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, ease: "easeOut" }}
                        >
                            <Content />
                        </motion.div>
                        <Box sx={{ width: { xs: '100%', md: 'auto' }, minWidth: 0 }}>
                            <motion.div
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
                                style={{ width: '100%' }}
                            >
                                <SignInCard />
                            </motion.div>
                        </Box>
                    </Stack>
                </AnimatedBackground>
            </AppTheme>
        </motion.div>

    );
}
