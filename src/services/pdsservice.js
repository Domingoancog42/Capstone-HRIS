import { api, buildApiUrl } from './api';

export const pdsService = {
    // Get PDS Data
    getPDSData: async (employeeId) => {
        try {
            const response = await api.get('/pds.php', {
                params: {
                    employee_id: employeeId,
                },
            });

            return response.data;
        } catch (error) {
            console.error('Error fetching PDS:', error);
            throw error;
        }
    },

    // Download PDF
    downloadPDF: (employeeId) => {
        const url = buildApiUrl(`pds.php?employee_id=${encodeURIComponent(employeeId)}&format=pdf`);
        window.open(url, '_blank', 'noopener,noreferrer');
    }
};
