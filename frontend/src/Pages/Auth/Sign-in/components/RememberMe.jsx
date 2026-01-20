// 📁 src/auth/Sign-in/components/RememberMe.jsx
import React from 'react';
import { FormControlLabel, Checkbox, Button } from '@mui/material';

export default function RememberMe({ rememberMe, setRememberMe, clearLogin, username }) {
    return (
        <>
            <FormControlLabel
                control={
                    <Checkbox
                        checked={rememberMe}
                        onChange={e => setRememberMe(e.target.checked)}
                        color="primary"
                    />
                }
                label="Remember me"
            />
            {rememberMe && username && (
                <Button 
                    onClick={clearLogin} 
                    size="small" 
                    sx={{ mt: -1 }}
                    tabIndex={-1}
                >
                    Clear remembered login
                </Button>
            )}
        </>
    );
}
