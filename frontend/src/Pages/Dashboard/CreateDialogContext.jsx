import React, { createContext, useContext, useState } from 'react';

const CreateDialogContext = createContext();

export const useCreateDialog = () => useContext(CreateDialogContext);

export const CreateDialogProvider = ({ children }) => {
    const [createMode, setCreateMode] = useState(false);
    const [createKey, setCreateKey] = useState(0);

    const openDialog = () => {
        setCreateKey(prev => prev + 1);
        setCreateMode(true);
    };

    const closeDialog = () => setCreateMode(false);

    return (
        <CreateDialogContext.Provider value={{
            createMode,
            createKey,
            openDialog,
            closeDialog,
        }}>
            {children}
        </CreateDialogContext.Provider>
    );
};
