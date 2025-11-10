// 📁 src/components/AnimatedBackground.jsx
import React, { useEffect, useRef, useState } from "react";
import { Stack } from "@mui/material";

export default function AnimatedBackground({ children }) {
    const bgRef = useRef(null);
    const [mouse, setMouse] = useState({ x: 50, y: 50 });

    useEffect(() => {
        const handleMouseMove = (e) => {
            const rect = bgRef.current?.getBoundingClientRect();
            if (rect) {
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                setMouse({ x, y });
            }
        };
        window.addEventListener("mousemove", handleMouseMove);
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, []);

    const backgroundGradient = `radial-gradient(ellipse at ${mouse.x}% ${mouse.y}%, hsl(210, 100%, 98%), hsl(210, 45%, 88%))`;
    const backgroundGradientDark = `radial-gradient(ellipse at ${mouse.x}% ${mouse.y}%, hsla(210, 100%, 22%, 0.5), hsl(220, 30%, 5%))`;

    return (
        <Stack
            ref={bgRef}
            component="main"
            direction="column"
            justifyContent="center"
            alignItems="center"
            sx={[
                {
                    minHeight: "100vh",
                    position: "relative",
                    px: 2,
                },
                (theme) => ({
                    "&::before": {
                        content: '""',
                        display: "block",
                        position: "absolute",
                        zIndex: -1,
                        inset: 0,
                        backgroundImage: backgroundGradient,
                        backgroundRepeat: "no-repeat",
                        transition: "background-position 0.3s ease",
                        ...theme.applyStyles?.("dark", {
                            backgroundImage: backgroundGradientDark,
                        }),
                    },
                }),
            ]}
        >
            {children}
        </Stack>
    );
}
