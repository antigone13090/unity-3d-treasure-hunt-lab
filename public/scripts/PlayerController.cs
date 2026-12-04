using UnityEngine;

[RequireComponent(typeof(CharacterController))]
public class PlayerController : MonoBehaviour
{
    public float speed = 5f;
    private CharacterController controller;
    private float vertical;

    void Awake() { controller = GetComponent<CharacterController>(); }

    void Update()
    {
        if (GameManager.Instance != null && GameManager.Instance.Finished) return;
        float x = 0f, z = 0f;
        if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow)) x++;
        if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.Q) || Input.GetKey(KeyCode.LeftArrow)) x--;
        if (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.Z) || Input.GetKey(KeyCode.UpArrow)) z++;
        if (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow)) z--;
        if (controller.isGrounded)
            vertical = Input.GetKeyDown(KeyCode.Space) ? 5f : -1f;
        vertical -= 12f * Time.deltaTime;
        Vector3 movement = Vector3.ClampMagnitude(new Vector3(x, 0, z), 1f) * speed;
        movement.y = vertical;
        controller.Move(movement * Time.deltaTime);
    }
}
