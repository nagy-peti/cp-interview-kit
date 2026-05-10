import { prisma } from '..';
import { UserAuth } from '../middleware/auth';

export async function verifyResourceOwnership(
  resourceType: string,
  resourceId: string,
  user: UserAuth
): Promise<boolean> {
  const { organizationId, id: userId } = user;

  if (resourceType === 'dashboard') {
    return !!(await prisma.dashboard.findFirst({ where: { id: resourceId, organizationId } }));
  }
  if (resourceType === 'widget') {
    return !!(await prisma.widget.findFirst({ where: { id: resourceId, organizationId } }));
  }
  if (resourceType === 'webhook') {
    return !!(await prisma.webhook.findFirst({ where: { id: resourceId, organizationId } }));
  }
  if (resourceType === 'apiKey') {
    return !!(await prisma.apiKey.findFirst({ where: { id: resourceId, organizationId } }));
  }
  if (resourceType === 'notification') {
    return !!(await prisma.notification.findFirst({ where: { id: resourceId, userId } }));
  }
  if (resourceType === 'session') {
    return !!(await prisma.session.findFirst({ where: { id: resourceId, userId } }));
  }
  return false;
}
