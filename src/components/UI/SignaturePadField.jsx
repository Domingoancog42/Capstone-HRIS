import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import SignatureCanvas from 'react-signature-canvas';

const SignaturePadField = forwardRef(function SignaturePadField({
  className = '',
  hint = 'Draw the employee signature inside the box.',
  label,
  onChange,
  value,
}, ref) {
  const [hasSignature, setHasSignature] = useState(false);
  const [signaturePadWidth, setSignaturePadWidth] = useState(0);
  const signaturePadRef = useRef(null);
  const signaturePadContainerRef = useRef(null);

  useEffect(() => {
    const updateSignaturePadWidth = () => {
      const nextWidth = signaturePadContainerRef.current?.clientWidth ?? 0;
      setSignaturePadWidth(nextWidth > 0 ? Math.floor(nextWidth) : 0);
    };

    updateSignaturePadWidth();

    let resizeObserver = null;

    if (
      typeof window.ResizeObserver === 'function' &&
      signaturePadContainerRef.current
    ) {
      resizeObserver = new window.ResizeObserver(updateSignaturePadWidth);
      resizeObserver.observe(signaturePadContainerRef.current);
    }

    window.addEventListener('resize', updateSignaturePadWidth);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateSignaturePadWidth);
    };
  }, []);

  useEffect(() => {
    if (!signaturePadWidth || !signaturePadRef.current) {
      return;
    }

    const signaturePad = signaturePadRef.current;
    signaturePad.clear();

    if (value && value.startsWith('data:image')) {
      try {
        signaturePad.fromDataURL(value);
        setHasSignature(true);
        return;
      } catch (error) {
        // Fall through to an empty pad if the saved signature cannot be drawn.
      }
    }

    setHasSignature(false);
  }, [signaturePadWidth, value]);

  const handleSignatureEnd = () => {
    const nextSignature =
      signaturePadRef.current && !signaturePadRef.current.isEmpty()
        ? signaturePadRef.current.toDataURL('image/png')
        : '';

    setHasSignature(Boolean(nextSignature));
    onChange(nextSignature);
  };

  const handleClearSignature = () => {
    signaturePadRef.current?.clear();
    setHasSignature(false);
    onChange('');
  };

  useImperativeHandle(
    ref,
    () => ({
      clear: handleClearSignature,
      getDataUrl: () =>
        signaturePadRef.current && !signaturePadRef.current.isEmpty()
          ? signaturePadRef.current.toDataURL('image/png')
          : '',
      isEmpty: () => signaturePadRef.current?.isEmpty() ?? true,
    }),
  );

  return (
    <div className={`user-modal-field ${className}`.trim()}>
      {label}
      <div className="employee-signature-pad">
        <div className="employee-signature-pad-surface" ref={signaturePadContainerRef}>
          {signaturePadWidth ? (
            <SignatureCanvas
              backgroundColor="rgba(255,255,255,1)"
              canvasProps={{
                className: 'employee-signature-pad-canvas',
                height: 180,
                width: signaturePadWidth,
              }}
              onEnd={handleSignatureEnd}
              penColor="#1e2d45"
              ref={signaturePadRef}
              throttle={0}
            />
          ) : null}
        </div>

        <div className="employee-signature-pad-actions-row">
          <p className="employee-signature-pad-hint">{hint}</p>

          <button
            className="user-modal-secondary employee-signature-pad-button"
            disabled={!hasSignature}
            onClick={handleClearSignature}
            type="button"
          >
            Clear signature
          </button>
        </div>
      </div>
    </div>
  );
});

export default SignaturePadField;
