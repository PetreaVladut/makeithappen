import React, { createContext, useContext, useState } from 'react';

const CreateDialogContext = createContext();

export const useCreateDialog = () => useContext(CreateDialogContext);

export const CreateDialogProvider = ({ children }) => {
    const [createMode, setCreateMode] = useState(false);
    const [createKey, setCreateKey] = useState(0);
    const [createTarget, setCreateTarget] = useState('project');
    const [createPayload, setCreatePayload] = useState(null);

    const openDialog = (target = 'project', payload = null) => {
        setCreateTarget(target);
        setCreatePayload(payload);
        setCreateKey(prev => prev + 1);
        setCreateMode(true);
    };

    const closeDialog = () => {
        setCreateMode(false);
        setCreatePayload(null);
    };

    return (
        <CreateDialogContext.Provider value={{
            createMode,
            createKey,
            createTarget,
            createPayload,
            openDialog,
            closeDialog,
        }}>
            {children}
        </CreateDialogContext.Provider>
    );
};
