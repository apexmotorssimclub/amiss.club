'use client';
import { useState, useEffect } from 'react';
import { humanACTrack, humanACCar, getTrackCountryByName } from '@/app/lib/api';

export default function TestFallback() {
  const [testData, setTestData] = useState<any>(null);

  useEffect(() => {
    fetch('http://localhost:8000/api/ac/test-fallback')
      .then(res => res.json())
      .then(data => setTestData(data))
      .catch(err => console.error('Error:', err));
  }, []);

  if (!testData) {
    return <div className="p-8 text-white">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-900 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">🧪 Test Automatic Fallback</h1>
        
        {/* Тест треков */}
        <div className="bg-gray-800 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">🏁 Track Names Test</h2>
          <div className="space-y-3">
            {testData.test_tracks.map((trackId: string) => {
              const country = getTrackCountryByName(trackId);
              return (
                <div key={trackId} className="flex items-center justify-between bg-gray-700 p-3 rounded">
                  <div>
                    <div className="text-white font-medium">{humanACTrack(trackId)}</div>
                    <div className="text-gray-400 text-sm">ID: {trackId}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-white">{country.flag} {country.country}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Тест машин */}
        <div className="bg-gray-800 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">🏎️ Car Names Test</h2>
          <div className="space-y-3">
            {testData.test_cars.map((carId: string) => (
              <div key={carId} className="flex items-center justify-between bg-gray-700 p-3 rounded">
                <div>
                  <div className="text-white font-medium">{humanACCar(carId)}</div>
                  <div className="text-gray-400 text-sm">ID: {carId}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Существующие данные для сравнения */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-white mb-4">✅ Existing Data (for comparison)</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h3 className="text-white font-medium mb-2">Tracks:</h3>
              <div className="space-y-1 text-sm">
                <div className="text-gray-300">{humanACTrack('fort_groznyi')}</div>
                <div className="text-gray-300">{humanACTrack('kazan_ring')}</div>
                <div className="text-gray-300">{humanACTrack('ks_nordschleife')}</div>
              </div>
            </div>
            <div>
              <h3 className="text-white font-medium mb-2">Cars:</h3>
              <div className="space-y-1 text-sm">
                <div className="text-gray-300">{humanACCar('fw_audi_rs3_tcr_2024')}</div>
                <div className="text-gray-300">{humanACCar('fw_cupra_tcr_2024')}</div>
                <div className="text-gray-300">{humanACCar('fw_honda_civic_tcr_2024')}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
