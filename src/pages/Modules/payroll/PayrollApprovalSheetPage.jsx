import React, { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import PayrollHistoryPage from './PayrollHistoryPage';

export default function PayrollApprovalSheetPage(props) {
  const [searchParams, setSearchParams] = useSearchParams();
  const hasInitializedSheetView = useRef(false);

  useEffect(() => {
    if (hasInitializedSheetView.current) {
      return;
    }

    hasInitializedSheetView.current = true;

    if (searchParams.get('view')) {
      return;
    }

    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.set('view', 'sheet');
    setSearchParams(nextSearchParams, { replace: true });
  }, [searchParams, setSearchParams]);

  return <PayrollHistoryPage {...props} />;
}
