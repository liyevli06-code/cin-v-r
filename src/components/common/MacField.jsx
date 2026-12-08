import './MacField.css';

/** MAC daxil etmə sahəsi: input + düymə + nümunələr + xəta siyahısı. */
export default function MacField({ id, label = 'MAC ünvanı', value, onChange, onSubmit, submitLabel = 'Yoxla', placeholder = '00:1A:2B:3C:4D:5E', examples = [], issues = [], disabled = false, children }) {
  return (
    <form
      className="card macfield"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(value);
      }}
    >
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="macfield-row">
        <input id={id} className={`input mono ${issues.length ? 'invalid' : ''}`} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off" spellCheck={false} aria-invalid={issues.length > 0} />
        {onSubmit && (
          <button type="submit" className="btn btn-primary" disabled={disabled}>
            {submitLabel}
          </button>
        )}
      </div>
      {issues.length > 0 && (
        <div className="notice error" role="alert" style={{ marginTop: 14 }}>
          <div>
            <b>MAC ünvanı düzgün deyil</b>
            <ul>
              {issues.map((i) => (
                <li key={i.code || i}>{i.message || i}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {examples.length > 0 && (
        <div className="macfield-examples">
          <span className="muted">Nümunələr:</span>
          {examples.map(([mac, hint]) => (
            <button type="button" key={mac} className="chip example-chip" title={hint} onClick={() => onChange(mac)}>
              <span className="mono">{mac}</span>
            </button>
          ))}
        </div>
      )}
      {children}
    </form>
  );
}
