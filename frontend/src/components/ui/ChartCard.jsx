import Card, { CardHeader } from './Card.jsx';
import { classNames } from '../../utils/format.js';

export function ChartCard({ title, subtitle, icon, actions, children, className, bodyClassName, height = 280 }) {
  return (
    <Card className={className}>
      <CardHeader title={title} subtitle={subtitle} icon={icon} actions={actions} />
      <div className={classNames('p-4 sm:p-5', bodyClassName)}>
        <div style={{ height }}>{children}</div>
      </div>
    </Card>
  );
}

export default ChartCard;
