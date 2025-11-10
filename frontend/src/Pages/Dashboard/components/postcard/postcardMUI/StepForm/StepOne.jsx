import React from "react";
import {
    Typography,
    TextField,
    Select,
    MenuItem,
    Box,
    FormControl,
    useTheme,
    InputLabel,
} from "@mui/material";
import { getCategoryIcon } from "../utils/categoryIcons.js";
import { LocalizationProvider, DatePicker } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";

const StepOne = ({ data, setData, errors }) => {
    const theme = useTheme();
    const isDark = theme.palette.mode === "dark";

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Box sx={{ width: "100%", maxWidth: 600, mx: "auto" }}>
                <Box sx={{ mt: 14, mb: 4, textAlign: "center" }}>
                    <Typography variant="h4" sx={{ color: "white", fontWeight: 600 }}>
                        Share Your Project Idea 🚀
                    </Typography>
                </Box>

                {/* Project Name */}
                <TextField
                    placeholder="Project Name"
                    fullWidth
                    margin="normal"
                    value={data.projectName || ""}
                    onChange={(e) =>
                        setData({ ...data, projectName: e.target.value.slice(0, 45) })
                    }
                    error={!!errors.projectName}
                    helperText={errors.projectName || "Max 45 characters"}
                    inputProps={{
                        maxLength: 45,
                        style: {
                            textAlign: "center",
                            color: isDark ? "white" : undefined,
                        },
                    }}
                />

                {/* Domain Select */}
                <FormControl
                    fullWidth
                    margin="normal"
                    error={!!errors.domain}
                    sx={{ borderRadius: 1 }}
                >
                    <InputLabel
                        id="domain-label"
                        shrink
                        sx={{
                            transform: "translate(14px, -18px) scale(0.75)",
                            color: "white",
                        }}
                    >
                        Select a domain
                    </InputLabel>

                    <Select
                        value={data.domain || ""}
                        onChange={(e) => setData({ ...data, domain: e.target.value })}
                        fullWidth
                        displayEmpty
                        notched={false}
                        sx={{
                            textAlign: "center",
                            ".MuiSelect-select": {
                                textAlign: "center",
                                py: 1.5,
                            },
                        }}
                        renderValue={(selected) => {
                            if (!selected) {
                                return (
                                    <span style={{ opacity: 0.6 }}>
                                        Select a domain
                                    </span>
                                );
                            }

                            const selectedIndustry = data.industries.find(i => i.code === selected);
                            return (
                                <span>
                                    {getCategoryIcon(selected)} {selectedIndustry?.label || selected}
                                </span>
                            );
                        }}
                    >
                        <MenuItem disabled value="">
                            <em>Select a domain</em>
                        </MenuItem>
                        {data.industries.map((ind) => (
                            <MenuItem
                                key={ind.id}
                                value={ind.code}
                            >
                                {getCategoryIcon(ind.code)} {ind.label}
                            </MenuItem>
                        ))}
                    </Select>

                    {errors.domain && (
                        <Typography
                            variant="caption"
                            color="error"
                            sx={{ pl: 1, mt: 0.5 }}
                        >
                            {errors.domain}
                        </Typography>
                    )}
                </FormControl>

                {/* Date Pickers */}
                <Box
                    display="flex"
                    flexDirection={{ xs: "column", sm: "row" }}
                    gap={2}
                    mt={3}
                >
                    {/* Start Date */}
                    <DatePicker
                        label="Start Date"
                        value={data.startDate ? dayjs(data.startDate) : null}
                        onChange={(newDate) =>
                            setData({
                                ...data,
                                startDate: newDate ? dayjs(newDate).format('YYYY-MM-DD') : null,
                            })
                        }
                        format="DD/MM/YYYY"
                        minDate={dayjs()}
                        slotProps={{
                            textField: {
                                fullWidth: true,
                                error: !!errors.startDate,
                                helperText: errors.startDate || "",
                                inputProps: {
                                    style: {
                                        textAlign: "center",
                                        color: isDark ? "white" : undefined,
                                    },
                                },
                            },
                        }}
                    />

                    {/* End Date */}
                    <DatePicker
                        label="End Date"
                        value={data.endDate ? dayjs(data.endDate) : null}
                        onChange={(newDate) =>
                            setData({
                                ...data,
                                endDate: newDate ? dayjs(newDate).format('YYYY-MM-DD') : null,
                            })
                        }
                        format="DD/MM/YYYY"
                        minDate={dayjs()}
                        slotProps={{
                            textField: {
                                fullWidth: true,
                                error: !!errors.endDate,
                                helperText: errors.endDate || "",
                                inputProps: {
                                    style: {
                                        textAlign: "center",
                                        color: isDark ? "white" : undefined,
                                    },
                                },
                            },
                        }}
                    />
                </Box>
            </Box>
        </LocalizationProvider>
    );
};

export default StepOne;