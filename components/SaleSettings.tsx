"use client";

import { useEffect, useState } from 'react';
import { Input } from './Input';
import { Button } from './Button';
import { Switch } from './Switch';
import { toast } from 'sonner';
import { useAuth } from '../helpers/useAuth';
import { SubscriptionSalesService } from '../helpers/subscriptionSalesService';

export const SaleSettings = () => {
  const auth = useAuth();
  const user = auth?.user;
  const [name, setName] = useState('Limited-time Sale');
  const [discount, setDiscount] = useState<number>(20);
  const [startAt, setStartAt] = useState<string>('');
  const [endAt, setEndAt] = useState<string>('');
  const [active, setActive] = useState<boolean>(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!user?.id) return;
      const sale = await SubscriptionSalesService.getActiveSale(user.id);
      if (sale) {
        setName(sale.name);
        setDiscount(sale.discount_percent);
        setStartAt(sale.start_at.slice(0,16));
        setEndAt(sale.end_at.slice(0,16));
        setActive(sale.is_active);
      }
    };
    load();
  }, [user?.id]);

  const save = async () => {
    if (!user?.id) return;
    if (!startAt || !endAt) {
      toast.error('Start and end date/time are required');
      return;
    }
    if (new Date(endAt) <= new Date(startAt)) {
      toast.error('End time must be after start time');
      return;
    }
    if (discount <= 0 || discount > 100) {
      toast.error('Discount must be between 1 and 100');
      return;
    }
    setLoading(true);
    const res = await SubscriptionSalesService.upsertSale(user.id, {
      name,
      discount_percent: discount,
      start_at: new Date(startAt).toISOString(),
      end_at: new Date(endAt).toISOString(),
      is_active: active
    });
    setLoading(false);
    if (res.success) toast.success('Sale saved'); else toast.error(res.message || 'Failed to save');
  };

  return (
    <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '1rem' }}>
      <label>
        <span>Name</span>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        <span>Discount (%)</span>
        <Input type="number" min={1} max={100} step={1} value={discount} onChange={(e) => setDiscount(parseInt(e.target.value || '0', 10))} />
      </label>
      <label>
        <span>Starts</span>
        <Input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
      </label>
      <label>
        <span>Ends</span>
        <Input type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
      </label>
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Switch checked={active} onCheckedChange={setActive} />
        <span>Active</span>
      </label>
      <div>
        <Button onClick={save} disabled={loading}>{loading ? 'Saving...' : 'Save Sale'}</Button>
      </div>
    </div>
  );
};

export default SaleSettings;


