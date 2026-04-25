import React, { useState, useEffect } from 'react';
import { pdsService } from '../services/pdsService';
import './PDSView.css';

const PDSView = ({ employeeId }) => {
    const [pdsData, setPdsData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPDSData();
    }, [employeeId]);

    const fetchPDSData = async () => {
        try {
            setLoading(true);
            const data = await pdsService.getPDSData(employeeId);
            setPdsData(data);
        } catch (error) {
            console.error('Error loading PDS:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadPDF = () => {
        pdsService.downloadPDF(employeeId);
    };

    if (loading) {
        return <div className="loading">Loading Personal Data Sheet...</div>;
    }

    if (!pdsData) {
        return <div className="error">Failed to load PDS data</div>;
    }

    const { personal_info, family, education, eligibility, work_experience, trainings, skills } = pdsData;

    return (
        <div className="pds-container">
            <div className="pds-actions">
                <button onClick={handleDownloadPDF} className="btn-download">
                    📄 Download PDF
                </button>
                <button onClick={() => window.print()} className="btn-print">
                    🖨️ Print
                </button>
            </div>

            <div className="pds-content">
                <table className="pds-table">
                    {/* HEADER */}
                    <thead>
                        <tr>
                            <th colSpan="4" className="pds-header">
                                <h2>CS FORM NO. 212</h2>
                                <h3>PERSONAL DATA SHEET</h3>
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {/* I. PERSONAL INFORMATION */}
                        <tr>
                            <td colSpan="4" className="section-title">
                                I. PERSONAL INFORMATION
                            </td>
                        </tr>
                        <tr>
                            <td className="label">SURNAME</td>
                            <td colSpan="3">{personal_info.lastname?.toUpperCase()}</td>
                        </tr>
                        <tr>
                            <td className="label">FIRST NAME</td>
                            <td colSpan="3">{personal_info.firstname?.toUpperCase()}</td>
                        </tr>
                        <tr>
                            <td className="label">MIDDLE NAME</td>
                            <td colSpan="3">{personal_info.middlename?.toUpperCase()}</td>
                        </tr>
                        <tr>
                            <td className="label">DATE OF BIRTH</td>
                            <td>{new Date(personal_info.birthdate).toLocaleDateString()}</td>
                            <td className="label">PLACE OF BIRTH</td>
                            <td>{personal_info.birthplace}</td>
                        </tr>
                        <tr>
                            <td className="label">SEX</td>
                            <td>{personal_info.sex}</td>
                            <td className="label">CIVIL STATUS</td>
                            <td>{personal_info.civil_status}</td>
                        </tr>
                        <tr>
                            <td className="label">HEIGHT (m)</td>
                            <td>{personal_info.height}</td>
                            <td className="label">WEIGHT (kg)</td>
                            <td>{personal_info.weight}</td>
                        </tr>
                        <tr>
                            <td className="label">BLOOD TYPE</td>
                            <td>{personal_info.blood_type}</td>
                            <td className="label">GSIS ID NO.</td>
                            <td>{personal_info.gsis_no}</td>
                        </tr>
                        <tr>
                            <td className="label">PAG-IBIG ID NO.</td>
                            <td>{personal_info.pagibig_no}</td>
                            <td className="label">PHILHEALTH NO.</td>
                            <td>{personal_info.philhealth_no}</td>
                        </tr>
                        <tr>
                            <td className="label">SSS NO.</td>
                            <td>{personal_info.sss_no}</td>
                            <td className="label">TIN NO.</td>
                            <td>{personal_info.tin_no}</td>
                        </tr>
                        <tr>
                            <td className="label">MOBILE NO.</td>
                            <td>{personal_info.mobile}</td>
                            <td className="label">EMAIL ADDRESS</td>
                            <td>{personal_info.email}</td>
                        </tr>

                        {/* II. FAMILY BACKGROUND */}
                        <tr>
                            <td colSpan="4" className="section-title">
                                II. FAMILY BACKGROUND
                            </td>
                        </tr>
                        {family.filter(f => f.relationship === 'Spouse').map((spouse, idx) => (
                            <React.Fragment key={idx}>
                                <tr>
                                    <td className="label">SPOUSE'S NAME</td>
                                    <td colSpan="3">
                                        {spouse.firstname} {spouse.lastname}
                                    </td>
                                </tr>
                                <tr>
                                    <td className="label">OCCUPATION</td>
                                    <td>{spouse.occupation}</td>
                                    <td className="label">EMPLOYER</td>
                                    <td>{spouse.employer}</td>
                                </tr>
                            </React.Fragment>
                        ))}

                        {/* CHILDREN */}
                        <tr>
                            <td colSpan="4" className="subsection-title">NAME of CHILDREN</td>
                        </tr>
                        <tr>
                            <td colSpan="3" className="text-center"><strong>NAME</strong></td>
                            <td className="text-center"><strong>DATE OF BIRTH</strong></td>
                        </tr>
                        {family.filter(f => f.relationship === 'Child').map((child, idx) => (
                            <tr key={idx}>
                                <td colSpan="3">{child.firstname} {child.lastname}</td>
                                <td className="text-center">
                                    {new Date(child.birthdate).toLocaleDateString()}
                                </td>
                            </tr>
                        ))}

                        {/* III. EDUCATIONAL BACKGROUND */}
                        <tr>
                            <td colSpan="4" className="section-title">
                                III. EDUCATIONAL BACKGROUND
                            </td>
                        </tr>
                        <tr className="text-center">
                            <td><strong>LEVEL</strong></td>
                            <td><strong>NAME OF SCHOOL</strong></td>
                            <td><strong>DEGREE/COURSE</strong></td>
                            <td><strong>YEAR GRADUATED</strong></td>
                        </tr>
                        {education.map((edu, idx) => (
                            <tr key={idx}>
                                <td>{edu.level}</td>
                                <td>{edu.school_name}</td>
                                <td>{edu.course}</td>
                                <td className="text-center">{edu.year_to}</td>
                            </tr>
                        ))}

                        {/* IV. CIVIL SERVICE ELIGIBILITY */}
                        <tr>
                            <td colSpan="4" className="section-title">
                                IV. CIVIL SERVICE ELIGIBILITY
                            </td>
                        </tr>
                        {eligibility.map((elig, idx) => (
                            <tr key={idx}>
                                <td colSpan="2">{elig.title}</td>
                                <td>Rating: {elig.rating}</td>
                                <td>{new Date(elig.exam_date).toLocaleDateString()}</td>
                            </tr>
                        ))}

                        {/* V. WORK EXPERIENCE */}
                        <tr>
                            <td colSpan="4" className="section-title">
                                V. WORK EXPERIENCE
                            </td>
                        </tr>
                        <tr className="text-center">
                            <td><strong>PERIOD</strong></td>
                            <td><strong>POSITION</strong></td>
                            <td><strong>COMPANY</strong></td>
                            <td><strong>SALARY</strong></td>
                        </tr>
                        {work_experience.map((work, idx) => (
                            <tr key={idx}>
                                <td className="text-center">
                                    {new Date(work.date_from).toLocaleDateString()} - 
                                    {work.date_to ? new Date(work.date_to).toLocaleDateString() : 'Present'}
                                </td>
                                <td>{work.position}</td>
                                <td>{work.company}</td>
                                <td className="text-right">
                                    ₱{parseFloat(work.salary).toLocaleString()}
                                </td>
                            </tr>
                        ))}

                        {/* VII. TRAININGS */}
                        <tr>
                            <td colSpan="4" className="section-title">
                                VII. LEARNING AND DEVELOPMENT
                            </td>
                        </tr>
                        {trainings.map((training, idx) => (
                            <tr key={idx}>
                                <td colSpan="2">{training.title}</td>
                                <td>{training.hours} hours</td>
                                <td>{training.sponsor}</td>
                            </tr>
                        ))}

                        {/* VIII. OTHER INFORMATION */}
                        <tr>
                            <td colSpan="4" className="section-title">
                                VIII. OTHER INFORMATION
                            </td>
                        </tr>
                        <tr>
                            <td className="label">SKILLS</td>
                            <td colSpan="3">
                                {skills.map(s => s.skill_name).join(', ')}
                            </td>
                        </tr>

                        {/* SIGNATURE */}
                        <tr>
                            <td colSpan="4" className="signature-section">
                                <div className="signature-box">
                                    <div className="signature-line"></div>
                                    <div>Signature</div>
                                    <div>Date: {new Date().toLocaleDateString()}</div>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default PDSView;