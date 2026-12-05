export const formatMarketQuestion = (question: string): string => {
  return question.replace(
    /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g,
    (timestamp) => {
      const date = new Date(timestamp);

      if (Number.isNaN(date.getTime())) return timestamp;

      return `${new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "medium",
        timeZone: "Asia/Kolkata",
      }).format(date)} IST`;
    },
  );
};
