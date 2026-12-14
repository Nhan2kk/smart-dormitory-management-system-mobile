import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import type { DepartureCheck } from "../../../models/request.model";
import { RoomUtilityService } from "../../../services/room-utility.service";
import { errorMessage } from "../../../shared/api";
import { Formatter } from "../../../shared/format";
import { useI18n } from "../../../shared/i18n/I18nProvider";
import { roomUtilityError } from "../../../shared/i18n/room-utility-messages";
import { makeStyles, spacing } from "../../../shared/theme";
import { Button, Callout, Card, FormSection, useToast } from "../../../shared/ui";
import { useAuth } from "../../auth/AuthProvider";

/**
 * Hiện thay cho form chuyển/trả phòng khi sinh viên còn là trưởng phòng hoặc còn công nợ: gửi đề nghị bàn giao và
 * mở màn thanh toán ngay tại đây, xử lý xong thì form tự mở.
 */
export function DepartureBlockers({ check, refreshing, onReload }: { check: DepartureCheck; refreshing: boolean; onReload: () => Promise<void> }) {
  const { t } = useI18n();
  const { notify } = useToast();
  const { request, user } = useAuth();
  const styles = useStyles();
  const api = useMemo(() => new RoomUtilityService(request), [request]);
  const [busy, setBusy] = useState(false);
  const account = check.account;
  const proposed = account?.members.find((member) => member.id === account.proposedRepresentativeId);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      notify(t("roomUtility.saved"), "success");
    } catch (error) {
      notify(roomUtilityError(errorMessage(error), t), "danger");
    } finally {
      await onReload();
      setBusy(false);
    }
  };

  return (
    <View>
      <Callout tone="warning" icon="alert-circle" title={t("requestForm.departure.title")}>
        {t("requestForm.departure.intro")}
      </Callout>

      {check.needsHandover && account && (
        <FormSection title={t("requestForm.departure.handoverTitle")} hint={t("requestForm.departure.handoverHint")}>
          {proposed ? (
            <Card style={styles.card}>
              <Text style={styles.label}>{t("roomUtility.pendingHandover", { name: proposed.name })}</Text>
              <Button label={t("roomUtility.cancelHandover")} variant="secondary" size="md" loading={busy} onPress={() => void run(() => api.cancel(account.roomId))} />
            </Card>
          ) : (
            account.members
              .filter((member) => member.id !== user?.id)
              .map((member) => (
                <Card key={member.id} style={styles.card}>
                  <Text style={styles.label}>{member.name}</Text>
                  <Button label={t("roomUtility.propose")} variant="secondary" size="md" disabled={busy} onPress={() => void run(() => api.propose(account.roomId, member.id))} />
                </Card>
              ))
          )}
        </FormSection>
      )}

      {check.utilityBills.length > 0 && (
        <FormSection title={t("requestForm.departure.utilityTitle")} hint={t("requestForm.departure.utilityHint")}>
          {check.utilityBills.map((bill) => (
            <Debt
              key={bill.id}
              label={`${bill.roomCode} · ${Formatter.date(bill.periodFrom)} – ${Formatter.date(bill.periodTo)}`}
              amount={bill.amount}
              onPay={() =>
                router.push({
                  pathname: "/debts/pay/[id]",
                  params: { id: bill.id, billId: bill.id, roomUtility: "true", title: `${t("roomUtility.title")} ${bill.roomCode}` },
                })
              }
            />
          ))}
        </FormSection>
      )}

      {check.bills.length > 0 && (
        <FormSection title={t("requestForm.departure.debtTitle")} hint={t("requestForm.departure.debtHint")}>
          {check.bills.map((bill) => (
            <Debt
              key={bill.id}
              label={bill.title}
              amount={bill.amount}
              onPay={() => router.push({ pathname: "/debts/pay/[id]", params: { id: bill.id, billId: bill.id, title: bill.title } })}
            />
          ))}
        </FormSection>
      )}

      <Button label={t("requestForm.departure.recheck")} variant="ghost" icon="refresh" loading={refreshing} onPress={() => void onReload()} style={{ marginTop: spacing.xl }} />
    </View>
  );
}

function Debt({ label, amount, onPay }: { label: string; amount: number; onPay: () => void }) {
  const { t } = useI18n();
  const styles = useStyles();
  return (
    <Card style={styles.card}>
      <View>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.amount}>{Formatter.currency(Number(amount))}</Text>
      </View>
      <Button label={t("requestForm.departure.pay")} size="md" onPress={onPay} />
    </Card>
  );
}

const useStyles = makeStyles(({ font }) => ({
  card: { gap: spacing.md, marginBottom: spacing.sm },
  label: { ...font.label },
  amount: { ...font.heading, marginTop: 2 },
}));
