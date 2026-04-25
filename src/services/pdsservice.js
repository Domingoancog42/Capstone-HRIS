const API_URL = 'http://localhost/your-hris/backend/api';

export const pdsService = {
    // Get PDS Data
    getPDSData: async (employeeId) => {
        try {
            const response = await fetch(`${API_URL}/pds/${employeeId}`);
            if (!response.ok) throw new Error('Failed to fetch PDS data');
            return await response.json();
        } catch (error) {
            console.error('Error fetching PDS:', error);
            throw error;
        }
    },

    // Download PDF
    downloadPDF: (employeeId) => {
        window.open(`${API_URL}/pds/${employeeId}/pdf`, '_blank');
    }
};