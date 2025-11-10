// fieldStyles.js
export const fieldStyles = (theme) => ({
    "& .MuiOutlinedInput-root": {
        backgroundColor: theme.palette.mode === "dark" ? "#101827" : "#f9f9f9",
        color: theme.palette.text.primary,
        "& fieldset": {
            borderColor: theme.palette.divider,
        },
        "&:hover fieldset": {
            borderColor: theme.palette.text.primary,
        },
        "&.Mui-focused fieldset": {
            borderColor: theme.palette.primary.main,
        },
    },
    "& input, & .MuiSelect-select, & textarea": {
        color: theme.palette.text.primary,
    },
    "& .MuiInputLabel-root": {
        color: theme.palette.text.primary,
    },
    "& .MuiFormHelperText-root": {
        color: theme.palette.error.main,
    },
});
