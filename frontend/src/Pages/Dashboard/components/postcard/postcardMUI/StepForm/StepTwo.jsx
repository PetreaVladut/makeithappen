import React, { useRef, useState } from "react";
import {
    Box,
    Typography,
    useTheme,
    Button,
    Stack,
    Tooltip
} from "@mui/material";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { modules, formats } from "../utils/quillConfig";
import AttachFileIcon from '@mui/icons-material/AttachFile';
import Edit from '@mui/icons-material/Edit';
import Description from '@mui/icons-material/Description';
import Cancel from '@mui/icons-material/Cancel';

const MAX_WORDS = 150;
const MAX_CHARACTERS = 1000;

const StepTwo = ({ data, setData, errors }) => {
    const theme = useTheme();
    const isDark = theme.palette.mode === "dark";

    const [wordCount, setWordCount] = useState(0);
    const [charCount, setCharCount] = useState(0);

    const quillRef = useRef(null);

    const handleClear = () => {
        setData({ ...data, description: "" });
        if (quillRef.current) {
            quillRef.current.getEditor().setText(""); // curăță și editorul Quill complet
        }
    };

    const handleDescriptionChange = (val) => {
        const tempText = val.replace(/<[^>]+>/g, '') || "";
        const tempWords = tempText.trim().split(/\s+/).filter(Boolean);
        let finalVal = val;

        // Tăiere hard dacă se depășește limita
        if (tempWords.length > MAX_WORDS || tempText.length > MAX_CHARACTERS) {
            const editor = quillRef.current?.getEditor();
            if (editor) {
                const plain = editor.getText().replace(/\s+/g, ' ').trim(); // text curat

                // Tăiem la 1000 caractere
                let limitedByChar = plain.slice(0, MAX_CHARACTERS);

                // Tăiem și la 150 de cuvinte
                const words = limitedByChar.split(' ').slice(0, MAX_WORDS);
                const finalPlain = words.join(' ');

                editor.setText(finalPlain);
                finalVal = editor.root.innerHTML;
            }
        }

        // Actualizări normale
        setData({ ...data, description: finalVal });

        // Recalculare
        const newPlain = finalVal.replace(/<[^>]+>/g, '') || "";
        setWordCount(newPlain.trim().split(/\s+/).filter(Boolean).length);
        setCharCount(newPlain.length);
    };

    React.useEffect(() => {
        const tooltips = {
            'ql-bold': 'Bold',
            'ql-italic': 'Italic',
            'ql-underline': 'Underline',
            'ql-strike': 'Strikethrough',
            'ql-color': 'Text color',
            'ql-background': 'Background color',
            'ql-align': 'Text alignment',
            'ql-list': 'List',
            'ql-blockquote': 'Blockquote',
            'ql-code-block': 'Code block',
            'ql-link': 'Insert link',
            'ql-clean': 'Remove formatting',
            'ql-header': 'Heading size'
        };

        Object.entries(tooltips).forEach(([className, title]) => {
            document.querySelectorAll(`.${className}`).forEach((btn) => {
                btn.setAttribute('title', title);
            });
        });
    }, []);

    React.useEffect(() => {
        const editor = quillRef.current?.getEditor();
        if (!editor) return;

        const handlePaste = (e) => {
            const clipboardText = e.clipboardData.getData('text/plain') || "";
            const currentText = editor.getText().replace(/\s+/g, ' ').trim();
            const currentWords = currentText.split(' ').filter(Boolean).length;
            const currentChars = currentText.length;

            const pastedWords = clipboardText.trim().split(/\s+/).length;
            const pastedChars = clipboardText.length;

            if (
                currentWords + pastedWords > MAX_WORDS ||
                currentChars + pastedChars > MAX_CHARACTERS
            ) {
                e.preventDefault();
            }
        };

        const quillEditor = editor.root;
        quillEditor.addEventListener("paste", handlePaste);

        return () => {
            quillEditor.removeEventListener("paste", handlePaste);
        };
    }, []);

    return (
        <Box>
            <Box sx={{ maxWidth: 700, mx: "auto", mt: 4, mb: 3, textAlign: "center" }}>
                <Typography
                    variant="h4"
                    fontWeight={700}
                    mb={1}
                    color="white"
                    sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}
                >
                    <Edit sx={{ color: '#2196f3' }} />
                    Project Description
                </Typography>
                <Tooltip title="Provide details about your idea, its goals, and how others can contribute." arrow>
                    <Typography variant="body2" color="text.secondary">
                        Include context, impact, and how your project stands out.
                    </Typography>
                </Tooltip>
            </Box>

            <Box
                sx={{
                    width: "100%",
                    maxWidth: 650,
                    mx: "auto",
                    borderRadius: 3,
                    overflow: "hidden",
                    boxShadow: isDark ? "0 4px 18px rgba(0,0,0,0.7)" : "0 6px 20px rgba(0,0,0,0.1)",
                    transition: "box-shadow 0.3s ease",
                    ".ql-toolbar": {
                        background: isDark ? "#1e2a3a" : "#f5f8fa",
                        border: `1px solid ${isDark ? "#2e3a4c" : "#ccd6dd"}`,
                        borderBottom: "none",
                        px: 2,
                        py: 1,
                    },
                    ".ql-toolbar .ql-stroke": {
                        stroke: isDark ? "#fff" : "#444",
                    },
                    ".ql-toolbar .ql-fill": {
                        fill: isDark ? "#fff" : "#444",
                    },
                    ".ql-toolbar .ql-picker": {
                        color: isDark ? "#fff" : "#444",
                    },
                    ".ql-toolbar .ql-picker-label": {
                        color: isDark ? "#fff" : "#444",
                    },
                    ".ql-toolbar .ql-picker-label::before": {
                        color: isDark ? "#fff" : "#444",
                    },
                    ".ql-toolbar .ql-picker-options": {
                        background: isDark ? "#1e2a3a" : "#fff",
                    },
                    ".ql-toolbar button:hover .ql-stroke, .ql-toolbar button:focus .ql-stroke": {
                        stroke: isDark ? "#3daa4a" : "#1976d2",
                    },
                    ".ql-toolbar button:hover .ql-fill, .ql-toolbar button:focus .ql-fill": {
                        fill: isDark ? "#3daa4a" : "#1976d2",
                    },
                    ".ql-container": {
                        background: isDark ? "#1e2a3a" : "#fff",
                        border: `1px solid ${isDark ? "#2e3a4c" : "#ccd6dd"}`,
                        borderTop: "none",
                    },
                    ".ql-editor": {
                        background: isDark ? "#1e2a3a" : "#fff",
                        color: isDark ? "#fff" : "#000",
                        fontSize: "1rem",
                        lineHeight: 1.7,
                        paddingTop: 1,
                        paddingLeft: 1,
                        paddingRight: 1,
                        paddingBottom: 16,
                        minHeight: 200,
                        maxHeight: 220,
                        overflowY: "auto",
                    },
                    ".ql-editor.ql-blank::before": {
                        color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.4)",
                        fontStyle: "italic",
                    }
                }}
            >
                <ReactQuill
                    ref={quillRef}
                    theme="snow"
                    value={data.description || ""}
                    onChange={handleDescriptionChange}
                    modules={modules}
                    formats={formats}
                    placeholder="Write a compelling description to attract interest and explain your goals..."
                />
            </Box>

            <Stack direction="row" justifyContent="space-between" alignItems="center" maxWidth={650} mx="auto" mt={2} px={1}>
                <Typography
                    variant="body2"
                    sx={{
                        color: (theme) =>
                            wordCount >= MAX_WORDS || charCount >= MAX_CHARACTERS
                                ? theme.palette.error.main
                                : theme.palette.text.secondary,
                        fontWeight: wordCount >= MAX_WORDS || charCount >= MAX_CHARACTERS ? 600 : 400,
                        transition: "color 0.3s, font-weight 0.3s",
                    }}
                >
                    {wordCount} / {MAX_WORDS} words | {charCount} / {MAX_CHARACTERS} characters
                </Typography>
                <Button
                    variant="outlined"
                    onClick={handleClear}
                    sx={{
                        borderColor: 'rgba(255,255,255,0.3)',
                        color: 'white',
                        backgroundColor: 'transparent',
                        fontWeight: 500,
                        px: 2,
                        py: 0.75,
                        borderRadius: 2,
                        textTransform: 'none',
                        '&:hover': {
                            borderColor: 'rgba(255,255,255,0.6)',
                            backgroundColor: 'rgba(255,255,255,0.08)',
                        },
                    }}
                >
                    Clear Description
                </Button>
            </Stack>

            {errors.description && (
                <Typography
                    mt={2}
                    color="error"
                    textAlign="center"
                    fontSize="0.9rem"
                    fontStyle="italic"
                >
                    {errors.description}
                </Typography>
            )}

            <Box display="flex" justifyContent="center" mt={3}>
                <Button
                    component="label"
                    variant="contained"
                    startIcon={<AttachFileIcon />}
                    sx={{
                        // Animație gradient: Albastru (#064b76) -> Verde (#3daa4a) -> Albastru (#064b76)
                        backgroundImage: "linear-gradient(90deg, #064b76 0%, #3daa4a 50%, #064b76 100%) !important",
                        backgroundSize: "200% auto !important",
                        color: "#fff !important",
                        "& .MuiSvgIcon-root": { color: "#fff !important" },
                        fontWeight: 600,
                        borderRadius: "20px",
                        px: 4,
                        py: 1.5,
                        boxShadow: "0 4px 12px rgba(6, 75, 118, 0.3) !important",
                        border: "none !important",
                        outline: "none !important",
                        borderColor: "transparent !important",
                        transition: "background-position 0.5s ease, box-shadow 0.3s ease, transform 0.1s ease",
                        "&:hover": {
                            backgroundPosition: "right center !important", // Inversează gradientul (Verde -> Albastru)
                            boxShadow: "0 6px 16px rgba(61, 170, 74, 0.4) !important",
                            border: "none !important",
                        },
                        "&:focus": {
                            outline: "none !important",
                            border: "none !important",
                        },
                        "&:focus-visible": {
                            outline: "none !important",
                            border: "none !important",
                        },
                        "&:active": {
                            transform: "scale(0.98)",
                        },
                        "&.MuiButton-contained": {
                            border: "none !important",
                        }
                    }}
                >
                    Add documents
                    <input
                        type="file"
                        accept="application/pdf"
                        multiple
                        hidden
                        onChange={(e) => {
                            const newFiles = Array.from(e.target.files).slice(0, 3);
                            if (newFiles.length + (data.documents?.length || 0) > 3) {
                                alert("Maximum 3 documents allowed.");
                                return;
                            }
                            const augmentedFiles = newFiles.map((file) => ({
                                file,
                                name: file.name,
                                previewUrl: URL.createObjectURL(file),
                            }));
                            setData({
                                ...data,
                                documents: [...(data.documents || []), ...augmentedFiles],
                            });
                        }}
                    />
                </Button>
            </Box>

            {/* List of uploaded documents (existing from server + newly added) */}
            {data.documents && data.documents.length > 0 && (
                <Box mt={{ xs: 5, sm: 2 }} textAlign="center">
                    <Typography variant="body2" color="text.secondary" mb={1}>
                        Attached Documents:
                    </Typography>
                    {data.documents.map((doc, index) => (
                        <Box key={doc.path ? `existing-${doc.path}` : index} display="flex" justifyContent="center" alignItems="center" gap={1} mb={0.5}>
                            <Typography fontSize="0.9rem" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <Description sx={{ fontSize: 18, color: '#ff9800' }} />
                                {doc.name || (doc.file && doc.file.name) || 'Document'}
                            </Typography>
                            {doc.previewUrl && (
                                <Button size="small" onClick={() => window.open(doc.previewUrl, '_blank')}>
                                    Preview
                                </Button>
                            )}
                            <Button
                                size="small"
                                variant="text"
                                color="error"
                                onClick={() => {
                                    const updatedDocs = [...data.documents];
                                    updatedDocs.splice(index, 1);
                                    setData({ ...data, documents: updatedDocs });
                                }}
                                sx={{ minWidth: "auto", fontSize: "1rem", padding: 0, lineHeight: 1 }}
                                title={doc.isExisting ? "Remove from project (file will be deleted on save)" : "Remove"}
                            >
                                <Cancel sx={{ color: '#f44336' }} />
                            </Button>
                        </Box>
                    ))}
                </Box>
            )}
        </Box>
    );
};

export default StepTwo;
