import SimpleProductPage from "./SimpleProductPage";

export default function AppointmentSchedulerProduct() {
  return (
    <SimpleProductPage
      title="Appointment Scheduler"
      description="Make scheduling meetings easier with booking pages."
      features={[
        "Customizable booking pages",
        "Availability management",
        "Automated scheduling",
        "Calendar integration",
      ]}
    />
  );
}
