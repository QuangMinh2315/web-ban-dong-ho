namespace BaseCore.APIService.Controllers
{
    internal static class OrderStatusRules
    {
        public const string Pending = "Pending";
        public const string Shipped = "Shipped";
        public const string Delivered = "Delivered";
        public const string Cancelled = "Cancelled";

        public const string AllowedStatusMessage = "Status must be one of: Pending, Shipped, Delivered, Cancelled";

        private static readonly Dictionary<string, string> AllowedStatuses = new(StringComparer.OrdinalIgnoreCase)
        {
            [Pending] = Pending,
            [Shipped] = Shipped,
            [Delivered] = Delivered,
            [Cancelled] = Cancelled
        };

        public static bool TryNormalize(string? status, out string normalizedStatus)
        {
            normalizedStatus = string.Empty;
            if (string.IsNullOrWhiteSpace(status))
            {
                return false;
            }

            if (!AllowedStatuses.TryGetValue(status.Trim(), out var foundStatus))
            {
                return false;
            }

            if (foundStatus == null)
            {
                return false;
            }

            normalizedStatus = foundStatus;
            return true;
        }

        public static bool Is(string? status, string expectedStatus)
        {
            return string.Equals(status, expectedStatus, StringComparison.OrdinalIgnoreCase);
        }
    }
}
