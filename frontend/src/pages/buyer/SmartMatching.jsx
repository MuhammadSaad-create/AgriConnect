import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { Page, Card, btn, money, date, Links } from './BuyerDashboard';

// Shared format for crop search fields. Blank optional filters are omitted.
export function SearchForm({ matching = false, onResult }) {
  const [busy, set] = useState(false),
    [error, fail] = useState('');
  async function search(e) {
    e.preventDefault();
    if (busy) return;
    const body = {};
    for (const [k, v] of new FormData(e.currentTarget))
      if (v.trim())
        body[k] = ['quantity', 'maxPrice', 'limit'].includes(k)
          ? Number(v)
          : v.trim();
    set(true);
    fail('');
    onResult(null);
    try {
      const { data } = matching
        ? await api.post('/smart-matching/recommend', body)
        : await api.get('/market-prices/compare', { params: body });
      onResult(data);
    } catch (err) {
      fail(getErrorMessage(err));
    } finally {
      set(false);
    }
  }
  return (
    <Card>
      <form onSubmit={search}>
        <div className="ac-grid ac-grid-3">
          <label>
            Crop name
            <input
              className="form-control"
              required
              name="cropName"
              placeholder="Wheat"
              minLength={2}
              maxLength={150}
            />
          </label>
          <label>
            Unit
            <select name="unit" className="form-select">
              {['KG', 'GRAM', 'TON', 'MAUND'].map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
          <label>
            Quality grade
            <select name="qualityGrade" className="form-select">
              <option value="">Any grade</option>
              {['A', 'B', 'C'].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          {matching ? (
            <>
              <label>
                Quantity
                <input
                  className="form-control"
                  type="number"
                  name="quantity"
                  required
                  min="1"
                  max="1000000000"
                />
              </label>
              <label>
                Maximum PKR per unit
                <input
                  className="form-control"
                  type="number"
                  name="maxPrice"
                  min="0.01"
                  step="0.01"
                  max="9999999999.99"
                />
              </label>
              <label>
                Preferred location
                <input
                  className="form-control"
                  name="location"
                  minLength={2}
                  maxLength={150}
                />
              </label>
              <label>
                Result limit
                <input
                  className="form-control"
                  type="number"
                  name="limit"
                  defaultValue={10}
                  min="1"
                  max="50"
                  required
                />
              </label>
            </>
          ) : (
            <>
              <label>
                From
                <input className="form-control" type="date" name="fromDate" />
              </label>
              <label>
                Through
                <input className="form-control" type="date" name="toDate" />
              </label>
            </>
          )}
        </div>
        <div className="mt-3">
          <button className={btn} disabled={busy}>
            {busy ? 'Searching…' : matching ? 'Find matches' : 'Compare cities'}
          </button>
        </div>
        {error && (
          <p className="text-danger mt-3" role="alert">
            {error}
          </p>
        )}
      </form>
    </Card>
  );
}
export default function SmartMatching() {
  const [result, show] = useState(null);
  return (
    <Page
      title="Smart matching"
      description="Rank available crops by price, stock and your preferences."
      icon={Sparkles}
    >
      <SearchForm matching onResult={show} />
      {result && (
        <>
          <p role="status">
            Showing {result.recommendations.length} of {result.totalMatches}{' '}
            matches
          </p>
          {result.recommendations.map((r) => (
            <Card key={r.listingId}>
              <div className="d-flex justify-content-between flex-wrap">
                <h5>{r.cropName}</h5>
                <strong className="text-success">{r.matchScore}% match</strong>
              </div>
              <p>
                {r.location} · Grade {r.qualityGrade} · {r.quantityAvailable}{' '}
                {r.unit} available until {date(r.availableUntil)}
              </p>
              <p>
                {money(r.pricePerUnit)} per {r.unit} · Estimated total{' '}
                <strong>{money(r.estimatedCost)}</strong>
              </p>
              <p className="ac-text-muted">{r.reasons.join(' · ')}</p>
              <Links items={{ 'Browse marketplace': '/buyer/marketplace' }} />
            </Card>
          ))}
        </>
      )}
    </Page>
  );
}
