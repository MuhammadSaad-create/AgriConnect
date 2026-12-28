import { useState } from 'react';
import { ChartColumn } from 'lucide-react';
import { SearchForm } from './SmartMatching';
import { Page, Card, money } from './BuyerDashboard';
export default function PriceComparison() {
  const [rows, show] = useState(null);
  return (
    <Page
      title="Price comparison"
      description="Compare recorded market prices across cities. Use the same grade and unit for a fair comparison."
      icon={ChartColumn}
    >
      <SearchForm onResult={show} />
      {rows && (
        <Card>
          {!rows.length ? (
            'No recorded prices match these filters.'
          ) : (
            <div className="ac-table-wrapper">
              <table className="ac-table">
                <caption>Average prices from lowest to highest</caption>
                <thead>
                  <tr>
                    {[
                      'Crop',
                      'City',
                      'Unit',
                      'Grade',
                      'Minimum',
                      'Average',
                      'Maximum',
                      'Records',
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td className="text-capitalize">{r.cropName}</td>
                      <td className="text-capitalize">{r.city}</td>
                      <td>{r.unit}</td>
                      <td>{r.qualityGrade}</td>
                      <td>{money(r.minimumPrice)}</td>
                      <td className="text-success fw-bold">
                        {money(r.averagePrice)}
                      </td>
                      <td>{money(r.maximumPrice)}</td>
                      <td>{r.totalRecords}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </Page>
  );
}
