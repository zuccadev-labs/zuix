import { Button, Field, Input, Modal } from "@zuccadev-labs/zuix-zui";

export default function ModalDemo() {
  return (
    <Modal
      trigger={<Button>Edit profile</Button>}
      title="Edit profile"
      description="Changes are saved to your account."
      footer={<Button variant="primary">Save</Button>}
    >
      <Field label="Name">
        <Input defaultValue="Ana Ruiz" />
      </Field>
    </Modal>
  );
}
