import { Alert, App, Button, Col, Form, Input, InputNumber, Row, Select, Tag } from 'antd';
import { useMemo } from 'react';
import { TbFileInvoice, TbPlus, TbTrash } from 'react-icons/tb';
import FileUpload from '@/components/common/FileUpload';
import InfoTip from '@/components/common/InfoTip';
import SectionCard from '@/components/common/SectionCard';
import { usePricingPolicyQuery } from '@/features/landing/api/publicApi';
import { apiError, money } from '@/utils/format';
import { useSendQuoteMutation, useServicesQuery } from '../api/bookingApi';

const emptyLine = { title: '', amount: undefined, kind: 'LABOUR' };

/**
 * Mechanic's digital estimate. Labour can be linked to a standard-rate
 * service (customer sees a warning if it is priced above the rate card);
 * parts above the policy limit need a shop bill photo.
 */
export default function QuoteBuilder({ b }) {
  const [sendQuote, { isLoading }] = useSendQuoteMutation();
  const { data: services = [] } = useServicesQuery({ vehicleType: b.vehicleType });
  const { data: policy } = usePricingPolicyQuery();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const items = Form.useWatch('items', form) ?? [];
  const billLimit = policy?.partBillRequiredAbove ?? 500;
  const isDoorstep = b.type === 'DOORSTEP';

  const byId = useMemo(() => Object.fromEntries(services.map((s) => [s.id, s])), [services]);
  const subtotal = items.reduce((s, i) => s + (Number(i?.amount) || 0), 0);

  const initialItems = b.quoteItems?.length
    ? b.quoteItems
    : isDoorstep && b.serviceItem
      ? [{ title: b.serviceItem.name, amount: b.serviceItem.basePrice, kind: 'LABOUR', serviceItemId: b.serviceItem.id }]
      : [emptyLine];

  const submit = async (v) => {
    try {
      await sendQuote({
        id: b.id,
        items: v.items.map((i) => ({
          title: i.title.trim(),
          amount: Number(i.amount),
          kind: i.kind,
          serviceItemId: i.serviceItemId || undefined,
          billPhotoUrl: i.billPhotoUrl || undefined,
        })),
      }).unwrap();
      message.success('Estimate sent to the customer for approval');
    } catch (e) {
      message.error(apiError(e));
    }
  };

  return (
    <SectionCard
      title="Digital estimate"
      icon={<TbFileInvoice />}
      data-tour="quote"
      extra={<InfoTip title="List labour and parts. The customer approves this in their app before you start. Visit fee is added automatically." />}
    >
      {isDoorstep && (
        <Alert
          type="info"
          showIcon
          className="rm-mb-16"
          message={`Fixed package: ${b.serviceItem?.name} at ${money(b.serviceItem?.basePrice)} must stay on the estimate. Add extra parts/labour only if the customer needs them.`}
        />
      )}
      <Form form={form} layout="vertical" initialValues={{ items: initialItems }} onFinish={submit} requiredMark={false}>
        <Form.List name="items">
          {(fields, { add, remove }) => (
            <div className="rm-quote-lines">
              {fields.map((f, idx) => {
                const line = items[idx] ?? {};
                const svc = byId[line.serviceItemId];
                const max = svc ? (svc.maxPrice ?? svc.basePrice * 1.5) : null;
                const above = max && Number(line.amount) > max;
                const needsBill = line.kind === 'PART' && Number(line.amount) > billLimit;
                return (
                  <div className="rm-quote-line" key={f.key}>
                    <Row gutter={[10, 0]}>
                      <Col xs={10} sm={6}>
                        <Form.Item name={[f.name, 'kind']} label="Type" rules={[{ required: true }]}>
                          <Select
                            options={[
                              { value: 'LABOUR', label: 'Labour' },
                              { value: 'PART', label: 'Part' },
                            ]}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={14} sm={11}>
                        <Form.Item name={[f.name, 'serviceItemId']} label="Standard service (optional)">
                          <Select
                            allowClear
                            disabled={line.kind === 'PART'}
                            placeholder="Link to rate card"
                            options={services.map((s) => ({ value: s.id, label: `${s.name} · up to ${money(s.maxPrice ?? s.basePrice * 1.5)}` }))}
                            onChange={(id) => {
                              const s = byId[id];
                              if (s && !form.getFieldValue(['items', f.name, 'title'])) {
                                form.setFieldValue(['items', f.name, 'title'], s.name);
                                form.setFieldValue(['items', f.name, 'amount'], s.basePrice);
                              }
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={7}>
                        <Form.Item
                          name={[f.name, 'amount']}
                          label="Amount"
                          rules={[
                            { required: true, message: 'Amount' },
                            { type: 'number', min: 1, max: 200000, message: '₹1 – ₹2,00,000' },
                          ]}
                        >
                          <InputNumber min={1} max={200000} prefix="₹" className="rm-w-100" precision={0} />
                        </Form.Item>
                      </Col>
                      <Col flex="auto">
                        <Form.Item
                          name={[f.name, 'title']}
                          label="Description"
                          rules={[
                            { required: true, whitespace: true, message: 'Describe the item' },
                            { min: 2, max: 120, message: '2–120 characters' },
                          ]}
                        >
                          <Input placeholder={line.kind === 'PART' ? 'E.g. Tubeless tyre 90/100-10' : 'E.g. Puncture repair'} maxLength={120} />
                        </Form.Item>
                      </Col>
                      <Col className="rm-quote-line__remove">
                        <Button icon={<TbTrash />} disabled={fields.length === 1} onClick={() => remove(f.name)} aria-label="Remove line" />
                      </Col>
                    </Row>
                    {line.kind === 'PART' && (
                      <Form.Item
                        name={[f.name, 'billPhotoUrl']}
                        label={needsBill ? `Shop bill photo (required above ${money(billLimit)})` : 'Shop bill photo (recommended)'}
                        rules={needsBill ? [{ required: true, message: 'Upload the shop bill for this part' }] : []}
                        className="rm-mb-0"
                      >
                        <FileUpload label="Upload bill photo" size="small" />
                      </Form.Item>
                    )}
                    {above && (
                      <Tag color="orange" className="rm-quote-line__flag">
                        Above standard rate ({money(max)}) — the customer will see this flag
                      </Tag>
                    )}
                  </div>
                );
              })}
              <Button type="dashed" block icon={<TbPlus />} onClick={() => add(emptyLine)} disabled={fields.length >= 20}>
                Add item
              </Button>
            </div>
          )}
        </Form.List>
        <div className="rm-quote-total">
          <span>
            Estimate subtotal <small>(+ visit {money(b.visitFee)} + fee {money(b.platformFee)})</small>
          </span>
          <strong>{money(subtotal)}</strong>
        </div>
        <Button type="primary" htmlType="submit" block size="large" loading={isLoading}>
          {b.status === 'QUOTED' ? 'Update estimate' : 'Send estimate to customer'}
        </Button>
      </Form>
    </SectionCard>
  );
}
