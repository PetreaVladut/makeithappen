import React from "react";
import { Box } from "@mui/material";

export const renderFormattedHTML = html => (
    <Box
        sx={{
            '& .ql-align-center': { textAlign: 'center' },
            '& .ql-align-right': { textAlign: 'right' },
            '& .ql-align-justify': { textAlign: 'justify' },
            '& .ql-font-serif': { fontFamily: 'serif' },
            '& .ql-font-monospace': { fontFamily: 'monospace' },
            '& .ql-size-small': { fontSize: '0.75em' },
            '& .ql-size-large': { fontSize: '1.5em' },
            '& .ql-size-huge': { fontSize: '2.5em' },
            '& .ql-direction-rtl': { direction: 'rtl', textAlign: 'right' },
            '& .ql-syntax': {
                fontFamily: 'monospace',
                backgroundColor: 'rgba(0, 0, 0, 0.2)',
                color: '#90caf9',
                padding: '15px',
                borderRadius: '8px',
                margin: '10px 0',
                whiteSpace: 'pre-wrap',
                overflowX: 'auto'
            },
            '& h1': {
                fontSize: '2rem',
                fontWeight: 600,
                color: 'white',
                marginBottom: '1rem',
                borderBottom: '2px solid rgba(144, 202, 249, 0.2)',
                paddingBottom: '0.5rem'
            },
            '& h2': {
                fontSize: '1.5rem',
                fontWeight: 600,
                color: 'white',
                marginBottom: '0.75rem'
            },
            '& h3': {
                fontSize: '1.25rem',
                fontWeight: 600,
                color: 'white',
                marginBottom: '0.75rem'
            },
            '& p': {
                marginBottom: '1rem',
                lineHeight: 1.6
            },
            '& ul, & ol': {
                paddingLeft: '1.5rem',
                marginBottom: '1rem'
            },
            '& li': {
                marginBottom: '0.5rem'
            },
            '& blockquote': {
                borderLeft: '4px solid rgba(144, 202, 249, 0.3)',
                paddingLeft: '1rem',
                margin: '1rem 0',
                fontStyle: 'italic',
                color: 'rgba(255, 255, 255, 0.8)'
            },
            '& a': {
                color: '#2196f3',
                textDecoration: 'none',
                '&:hover': {
                    textDecoration: 'underline'
                }
            },
            '& strong': {
                color: '#90caf9',
                fontWeight: 600
            },
            '& em': {
                fontStyle: 'italic'
            },
            '& u': {
                textDecoration: 'underline'
            },
            '& s': {
                textDecoration: 'line-through'
            },
        }}
        dangerouslySetInnerHTML={{ __html: html }}
    />
);