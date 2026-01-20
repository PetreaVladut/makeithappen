import React, {useRef, useState} from "react";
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
                        borderTopLeftRadius: 12,
                        borderTopRightRadius: 12,
                    },
                    ".ql-container": {
                        background: isDark ? "#111" : "#fff",
                        border: `1px solid ${isDark ? "#2e3a4c" : "#ccd6dd"}`,
                        borderTop: "none",
                        borderBottomLeftRadius: 12,
                        borderBottomRightRadius: 12,
                    },
                    ".ql-editor": {
                        background: isDark ? "#111" : "#fff",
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
                <Button variant="outlined" color="primary" onClick={handleClear} sx={
                    {
                        backgroundColor: theme.palette.mode === 'dark' ? '#f5f5f5' : '#000',  // fundal negru pe light mode
                        color: theme.palette.mode === 'dark' ? '#000' : '#fff',               // text alb pe light mode
                        '&:hover': {
                            backgroundColor: theme.palette.mode === 'dark' ? '#e0e0e0' : '#111',  // mai închis pe hover în light
                            color: '#fff',
                            borderColor: theme.palette.mode === 'dark' ? '#999' : '#fff',
                        },
                    }
                }>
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
                        backgroundColor: theme.palette.mode === 'dark' ? '#f5f5f5' : '#000',  // fundal negru pe light mode
                        color: theme.palette.mode === 'dark' ? '#000' : '#fff',               // text alb pe light mode
                        fontWeight: 600,
                        borderRadius: 4,
                        px: 4,
                        py: 1.5,
                        boxShadow: theme.palette.mode === 'dark'
                            ? "0 4px 10px rgba(0,0,0,0.15)"
                            : "0 4px 6px rgba(0,0,0,0.1)",
                        border: theme.palette.mode === 'light' ? "1px solid #ccc" : "none",
                        transition: "all 0.3s ease",
                        "&:hover": {
                            background: "linear-gradient(to right, #C7DA2C, #33A749)",
                            color: "#fff",
                            boxShadow: "0 6px 12px rgba(0,0,0,0.2)",
                        },
                        "&:active": {
                            transform: "scale(0.98)",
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

            {/* List of uploaded documents */}
            {data.documents && data.documents.length > 0 && (
                <Box mt={{ xs: 5, sm: 2 }} textAlign="center">
                    <Typography variant="body2" color="text.secondary" mb={1}>
                        Attached Documents:
                    </Typography>
                    {data.documents.map((doc, index) => (
                        <Box key={index} display="flex" justifyContent="center" alignItems="center" gap={1} mb={0.5}>
                            <Typography fontSize="0.9rem" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <Description sx={{ fontSize: 18, color: '#ff9800' }} />
                                {doc.name}
                            </Typography>
                            <Button size="small" onClick={() => window.open(doc.previewUrl, '_blank')}>Preview</Button>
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
                            ><Cancel sx={{ color: '#f44336' }} /></Button>
                        </Box>
                    ))}
                </Box>
            )}
        </Box>
    );
};

export default StepTwo;
