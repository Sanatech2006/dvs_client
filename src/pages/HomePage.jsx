import { useEffect, useState } from 'react';
import { fetchHealthStatus } from '../api/health';
import { ENV } from '../config/env';

export default function HomePage() {
  const [apiStatus, setApiStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    fetchHealthStatus()
      .then((data) => {
        if (active) {
          setApiStatus(data?.status === 'ok' ? 'connected' : 'unexpected');
        }
      })
      .catch(() => {
        if (active) {
          setApiStatus('unreachable');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">{ENV.APP_NAME}</h1>
      <p className="mt-2 text-sm text-slate-600">
        Frontend repository initialized and ready for feature implementation.
      </p>
      <div className="mt-6 flex items-center gap-3 text-sm">
        <span className="font-medium text-slate-700">API Status:</span>
        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800">
          {apiStatus}
        </span>
      </div>
    </section>
  );
}
