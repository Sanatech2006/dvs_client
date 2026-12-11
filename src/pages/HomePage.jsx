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
    <section className="dvs-card rounded-[20px] border border-[#EAECEF] bg-white p-8">
      <h1 className="text-2xl font-bold tracking-tight text-[#12131A]">{ENV.APP_NAME}</h1>
      <p className="mt-2 text-sm text-[#646A7B]">
        Frontend repository initialized and ready for feature implementation.
      </p>
      <div className="mt-6 flex items-center gap-3 text-sm">
        <span className="font-medium text-[#333747]">API Status:</span>
        <span className="rounded-full border border-[#DCE3FF] bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#3E38F5]">
          {apiStatus}
        </span>
      </div>
    </section>
  );
}
