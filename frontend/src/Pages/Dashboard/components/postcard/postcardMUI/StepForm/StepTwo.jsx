import React, { useRef, useState } from "react";
import {
    Box,
    Typography,
    useTheme,
    Button,
    Stack,
    Tooltip,
    TextField,
    Checkbox,
    Paper,
    IconButton
} from "@mui/material";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { modules, formats } from "../utils/quillConfig";
import AttachFileIcon from '@mui/icons-material/AttachFile';
import Edit from '@mui/icons-material/Edit';
import Description from '@mui/icons-material/Description';
import Cancel from '@mui/icons-material/Cancel';
import Person from '@mui/icons-material/Person';
import PersonAdd from '@mui/icons-material/PersonAdd';
import Delete from '@mui/icons-material/Delete';
import { isValidEmail } from "../utils/validation";

const MAX_WORDS = 300;
const MAX_CHARACTERS = 2000;

const StepTwo = ({ data, setData, errors, currentUser }) => {
    const theme = useTheme();
    const isDark = theme.palette.mode === "dark";

    const [wordCount, setWordCount] = useState(0);
    const [charCount, setCharCount] = useState(0);

    const quillRef = useRef(null);

    const contactPersons = data.contact_persons || [];
    const currentUserFullName = currentUser
        ? ([(currentUser.first_name || '').trim(), (currentUser.last_name || '').trim()].join(' ').trim() || currentUser.email || '')
        : '';
    const isCurrentUserContact = currentUser && currentUser.email && contactPersons.some((cp) => (cp.email || '').trim().toLowerCase() === (currentUser.email || '').trim().toLowerCase());

    const setContactPersons = (next) => setData({ ...data, contact_persons: next });

    const handleIAmContactChange = (checked) => {
        if (checked) {
            if (!currentUser || !currentUser.email) return;
            const already = contactPersons.some((cp) => (cp.email || '').trim().toLowerCase() === (currentUser.email || '').trim().toLowerCase());
            if (!already) {
                setContactPersons([{ name: currentUserFullName || currentUser.email, email: currentUser.email }, ...contactPersons]);
            }
        } else {
            setContactPersons(contactPersons.filter((cp) => (cp.email || '').trim().toLowerCase() !== (currentUser && currentUser.email ? currentUser.email : '').trim().toLowerCase()));
        }
    };

    const addContactPerson = () => setContactPersons([...contactPersons, { name: '', email: '' }]);
    const removeContactPerson = (index) => setContactPersons(contactPersons.filter((_, i) => i !== index));
    const updateContactPerson = (index, field, value) => {
        const next = [...contactPersons];
        next[index] = { ...next[index], [field]: value };
        setContactPersons(next);
    };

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

                // Tăiem la MAX_CHARACTERS
                let limitedByChar = plain.slice(0, MAX_CHARACTERS);

                // Tăiem și la MAX_WORDS cuvinte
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

            {/* Contact Person(s) Section */}
            <Box sx={{ mt: 4, maxWidth: 650, mx: 'auto' }}>
                <Typography variant="h6" sx={{ color: 'white', mb: 1.5, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                    <Person sx={{ fontSize: 20, color: '#2196f3' }} />
                    Contact Person(s)
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 2, textAlign: 'center' }}>
                    Who can be reached for additional information about this project. You can add yourself by checking the option below, or add other contact persons.
                </Typography>

                {(currentUser && currentUser.email) && (
                    <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 0.5 }}>
                        <Checkbox
                            size="small"
                            checked={isCurrentUserContact}
                            onChange={(e) => handleIAmContactChange(e.target.checked)}
                            sx={{
                                color: 'rgba(255,255,255,0.7)',
                                '&.Mui-checked': { color: '#2196f3' },
                            }}
                        />
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                            I am a contact person (use my name and email)
                        </Typography>
                    </Box>
                )}

                {contactPersons.map((cp, index) => {
                    const isCurrentUserRow = currentUser && currentUser.email && (cp.email || '').trim().toLowerCase() === (currentUser.email || '').trim().toLowerCase();
                    return (
                        <Paper
                            key={index}
                            sx={{
                                p: 2,
                                mb: 1.5,
                                background: 'rgba(255,255,255,0.05)',
                                borderRadius: 2,
                            }}
                        >
                            <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
                                <TextField
                                    placeholder="Full name"
                                    value={cp.name || ''}
                                    onChange={(e) => updateContactPerson(index, 'name', e.target.value)}
                                    size="small"
                                    inputProps={{ readOnly: isCurrentUserRow }}
                                    sx={{
                                        flex: 1,
                                        minWidth: 140,
                                        '& .MuiOutlinedInput-root': {
                                            backgroundColor: 'rgba(30, 42, 58, 0.8)',
                                            borderRadius: 2,
                                            '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.2)' },
                                            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.4)' },
                                        },
                                        '& input': { color: isCurrentUserRow ? 'rgba(255,255,255,0.5)' : 'white' },
                                    }}
                                />
                                <TextField
                                    placeholder="Email"
                                    type="email"
                                    value={cp.email || ''}
                                    onChange={(e) => updateContactPerson(index, 'email', e.target.value)}
                                    size="small"
                                    inputProps={{ readOnly: isCurrentUserRow }}
                                    error={!(cp.email || '').trim() ? false : !isValidEmail(cp.email)}
                                    helperText={!(cp.email || '').trim() ? '' : !isValidEmail(cp.email) ? 'Enter a valid email address' : ''}
                                    FormHelperTextProps={{ sx: { color: 'rgba(255,200,200,0.9)' } }}
                                    sx={{
                                        flex: 1,
                                        minWidth: 160,
                                        '& .MuiOutlinedInput-root': {
                                            backgroundColor: 'rgba(30, 42, 58, 0.8)',
                                            borderRadius: 2,
                                            '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.2)' },
                                            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.4)' },
                                        },
                                        '& input': { color: isCurrentUserRow ? 'rgba(255,255,255,0.5)' : 'white' },
                                    }}
                                />
                                <IconButton onClick={() => removeContactPerson(index)} sx={{ color: '#f44336' }} size="small">
                                    <Delete />
                                </IconButton>
                            </Box>
                        </Paper>
                    );
                })}

                <Button
                    variant="outlined"
                    size="small"
                    startIcon={<PersonAdd />}
                    onClick={addContactPerson}
                    sx={{
                        mt: 1,
                        color: 'white',
                        borderColor: 'rgba(255,255,255,0.3)',
                        '&:hover': { borderColor: 'white' },
                    }}
                >
                    Add contact person
                </Button>
                {errors.contact_persons && (
                    <Typography color="error" sx={{ mt: 1.5, textAlign: 'center', fontSize: '0.9rem', fontStyle: 'italic' }}>
                        {errors.contact_persons}
                    </Typography>
                )}
            </Box>
        </Box>
    );
};

export default StepTwo;
