/** Loại hồ sơ lưu trú (giá trị `recordType` backend trả về). */
export enum ResidencyRecordType {
  New = "new",
  RoomTransfer = "room_transfer",
  Checkout = "checkout",
}

/** Trạng thái lưu trú của sinh viên do BE suy ra (đăng ký, nhận phòng, trả phòng). */
export enum ResidencyStatus {
  CheckoutPending = "checkout_pending",
  AwaitingCheckIn = "awaiting_check_in",
  Resident = "resident",
  Registering = "registering",
  CheckedOut = "checked_out",
  NotRegistered = "not_registered",
}
